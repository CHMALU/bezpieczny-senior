// Zachowanie sw.js bez przeglądarki: plik uruchomiony w vm z udawanymi caches, fetch i zegarem. Najpierw sieć
// (z pominięciem pamięci HTTP; odpowiedź odświeża kopię w pamięci), bez sieci albo przy sieci wolniejszej niż
// NETWORK_WAIT_MS kopia z pamięci; tylko zapytania GET z tego samego źródła.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const SOURCE = readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const CACHE = /^const CACHE = "(.+)";$/m.exec(SOURCE)[1];
const NETWORK_WAIT_MS = Number(/^const NETWORK_WAIT_MS = (\d+);$/m.exec(SOURCE)[1]);
const ASSETS = JSON.parse(/const ASSETS = (\[[\s\S]*?\]);/.exec(SOURCE)[1]);
const ROOT = 'https://example.test/bezpieczny-senior/';
const abs = (url) => new URL(url, ROOT).href;
const withoutSearch = (url) => abs(url).split('?')[0];

// Cache Storage w pamięci: nazwa → (adres → treść). Wpisy podaje się adresami względem ROOT.
function fakeCaches(initial) {
  const store = new Map(Object.entries(initial)
    .map(([name, entries]) => [name, new Map(Object.entries(entries).map(([url, body]) => [abs(url), body]))]));
  const cache = (entries) => ({
    async match(request, { ignoreSearch = false } = {}) {
      const url = abs(request.url ?? request);
      const key = entries.has(url) ? url
        : ignoreSearch ? [...entries.keys()].find((k) => withoutSearch(k) === withoutSearch(url)) : undefined;
      return key === undefined ? undefined : new Response(entries.get(key));
    },
    async put(request, response) {
      entries.set(abs(request.url ?? request), await response.text());
    },
    async addAll(requests) {
      const responses = await Promise.all(requests.map((request) => store.fetch(request)));
      if (responses.some((response) => !response.ok)) throw new TypeError('addAll: odpowiedź nie 200');
      await Promise.all(requests.map((request, i) => this.put(request, responses[i])));
    },
  });
  return Object.assign(store, {
    api: {
      open: async (name) => cache(store.get(name) ?? store.set(name, new Map()).get(name)),
      keys: async () => [...store.keys()],
      delete: async (name) => store.delete(name),
    },
    entries: (name) => Object.fromEntries(store.get(name) ?? []),
  });
}

// Udawany zegar: setTimeout service workera i opóźnione odpowiedzi sieci czekają, aż test przesunie czas (advance).
// Między kolejnymi licznikami kończą się zaległe obietnice (zapisy do pamięci, odpowiedzi).
function fakeClock() {
  let now = 0;
  let nextId = 1;
  const timers = new Map();
  const settle = () => new Promise((resolve) => { setImmediate(resolve); });
  return {
    setTimeout: (fn, ms = 0) => { timers.set(nextId, { fn, at: now + ms }); return nextId++; },
    clearTimeout: (id) => { timers.delete(id); },
    async advance(ms) {
      const until = now + ms;
      await settle();
      for (;;) {
        const due = [...timers].filter(([, t]) => t.at <= until).sort(([, a], [, b]) => a.at - b.at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].fn();
        await settle();
      }
      now = until;
    },
  };
}

// Service worker w osobnym kontekście. server: adres względem ROOT → treść (inaczej 404); offline: fetch rzuca błąd;
// delay: adres → ms, po których sieć odpowiada (czas z udawanego zegara). fetched: adres i tryb pamięci HTTP
// każdego zapytania do sieci.
function startWorker({ server = {}, offline = false, caches = {}, delay = {} } = {}) {
  const storage = fakeCaches(caches);
  const clock = fakeClock();
  const fetched = [];
  const find = (map, request) => Object.entries(map).find(([url]) => abs(url) === abs(request.url))?.[1];
  storage.fetch = async (request, init = {}) => {
    fetched.push({ url: request.url, cache: init.cache ?? request.cache });
    if (offline) throw new TypeError('Failed to fetch');
    const wait = find(delay, request);
    if (wait) await new Promise((resolve) => { clock.setTimeout(resolve, wait); });
    const body = find(server, request);
    return body === undefined ? new Response('Nie znaleziono', { status: 404 }) : new Response(body);
  };
  const listeners = new Map();
  const calls = { skipWaiting: 0, claim: 0 };
  const scope = vm.createContext({
    location: new URL('sw.js', ROOT),
    addEventListener: (type, listener) => listeners.set(type, listener),
    skipWaiting: async () => { calls.skipWaiting += 1; },
    clients: { claim: async () => { calls.claim += 1; } },
    caches: storage.api,
    fetch: storage.fetch,
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
    URL, Request, Response, console,
  });
  scope.self = scope;
  vm.runInContext(SOURCE, scope);

  // Zdarzenie install albo activate: czeka na waitUntil.
  async function lifecycle(type) {
    const waits = [];
    listeners.get(type)({ waitUntil: (promise) => waits.push(promise) });
    await Promise.all(waits);
  }

  // Zdarzenie fetch: responded (odpowiedź z respondWith, null: service worker przepuszcza zapytanie) i done
  // (zakończenie wszystkich waitUntil). Wywołania waitUntil po zakończeniu obsługi zdarzenia (pusty respondWith
  // i waitUntil) przeglądarka odrzuca: tu wypadają z late i test je sprawdza.
  function dispatch(url, { method = 'GET', mode = 'cors' } = {}) {
    let responded = Promise.resolve(null);
    let open = true;
    const waits = [];
    const late = [];
    listeners.get('fetch')({
      request: { url: abs(url), method, mode },
      respondWith: (response) => { responded = Promise.resolve(response); },
      waitUntil: (promise) => (open ? waits : late).push(promise),
    });
    responded.finally(() => Promise.allSettled(waits)).finally(() => { open = false; });
    // waitUntil może dojść w trakcie czekania na poprzednie: czekamy, aż nie przybywa nowych.
    const done = (async () => {
      for (let settled = 0; settled < waits.length;) {
        const count = waits.length;
        await Promise.all(waits);
        settled = count;
      }
    })();
    return { responded, done, late };
  }

  async function request(url, options) {
    const { responded, done } = dispatch(url, options);
    const response = await responded;
    await done;
    return response;
  }

  return { storage, fetched, calls, clock, lifecycle, dispatch, request };
}

test('install: komplet ASSETS z serwera (z pominięciem pamięci HTTP) w pamięci CACHE, od razu aktywny', async () => {
  const server = Object.fromEntries(ASSETS.map((url) => [url, `treść ${url}`]));
  const worker = startWorker({ server });
  await worker.lifecycle('install');
  assert.deepEqual(worker.storage.entries(CACHE), Object.fromEntries(ASSETS.map((url) => [abs(url), `treść ${url}`])));
  assert.ok(worker.fetched.every((request) => request.cache === 'reload'));
  assert.equal(worker.fetched.length, ASSETS.length);
  assert.equal(worker.calls.skipWaiting, 1);
});

test('install: brak pliku z listy przerywa instalację (stary service worker zostaje)', async () => {
  const worker = startWorker({ server: { './': 'demo' } });
  await assert.rejects(worker.lifecycle('install'));
  assert.equal(worker.calls.skipWaiting, 0);
});

test('activate: kasuje starsze wersje swojej pamięci, cudze z tej domeny zostają; przejmuje karty', async () => {
  const worker = startWorker({ caches: { 'bs-v0': {}, [CACHE]: {}, 'inna-strona-v1': {}, 'bs-tools': {} } });
  await worker.lifecycle('activate');
  assert.deepEqual([...worker.storage.keys()].sort(), [CACHE, 'bs-tools', 'inna-strona-v1'].sort());
  assert.equal(worker.calls.claim, 1);
});

test('fetch z siecią: odpowiedź z sieci (z pominięciem pamięci HTTP), kopia w pamięci odświeżona (nawet bez podbicia CACHE)', async () => {
  const worker = startWorker({
    server: { 'senior/app.js': 'nowa' },
    caches: { [CACHE]: { 'senior/app.js': 'stara' } },
  });
  const response = await worker.request('senior/app.js');
  assert.equal(await response.text(), 'nowa');
  assert.equal(worker.storage.entries(CACHE)[abs('senior/app.js')], 'nowa');
  assert.deepEqual(worker.fetched, [{ url: abs('senior/app.js'), cache: 'no-cache' }]);
});

test('wolna sieć przy kopii w pamięci: po NETWORK_WAIT_MS kopia, a późna odpowiedź sieci i tak odświeża kopię', async () => {
  const worker = startWorker({
    server: { 'senior/app.js': 'nowa' },
    caches: { [CACHE]: { 'senior/app.js': 'stara' } },
    delay: { 'senior/app.js': NETWORK_WAIT_MS + 2000 },
  });
  assert.ok(NETWORK_WAIT_MS >= 2000 && NETWORK_WAIT_MS <= 5000, `rozsądny limit: ${NETWORK_WAIT_MS} ms`);
  const { responded, done, late } = worker.dispatch('senior/app.js');
  let answered = false;
  responded.then(() => { answered = true; });
  await worker.clock.advance(NETWORK_WAIT_MS - 1);
  assert.equal(answered, false, 'przed limitem czeka na sieć');
  await worker.clock.advance(1);
  assert.equal(answered, true);
  assert.equal(await (await responded).text(), 'stara');
  assert.equal(worker.storage.entries(CACHE)[abs('senior/app.js')], 'stara');
  await worker.clock.advance(2000);
  await done;
  assert.equal(worker.storage.entries(CACHE)[abs('senior/app.js')], 'nowa');
  assert.deepEqual(late, [], 'zapis kopii zgłoszony w waitUntil, zanim stronie odpowiedziała kopia');
});

test('wolna sieć bez kopii w pamięci: czeka na sieć dłużej niż NETWORK_WAIT_MS', async () => {
  const worker = startWorker({ server: { 'shared/nowy.js': 'nowy' }, delay: { 'shared/nowy.js': 4 * NETWORK_WAIT_MS } });
  const { responded, done } = worker.dispatch('shared/nowy.js');
  let answered = false;
  responded.then(() => { answered = true; });
  await worker.clock.advance(4 * NETWORK_WAIT_MS - 1);
  assert.equal(answered, false);
  await worker.clock.advance(1);
  assert.equal(await (await responded).text(), 'nowy');
  await done;
  assert.equal(worker.storage.entries(CACHE)[abs('shared/nowy.js')], 'nowy');
});

test('szybka sieć przy kopii w pamięci: odpowiedź z sieci, licznik limitu skasowany', async () => {
  const worker = startWorker({
    server: { 'shared/data.js': 'nowe dane' },
    caches: { [CACHE]: { 'shared/data.js': 'stare dane' } },
    delay: { 'shared/data.js': NETWORK_WAIT_MS - 1 },
  });
  const { responded, done } = worker.dispatch('shared/data.js');
  await worker.clock.advance(NETWORK_WAIT_MS - 1);
  assert.equal(await (await responded).text(), 'nowe dane');
  await done;
  await worker.clock.advance(10 * NETWORK_WAIT_MS); // skasowany licznik niczego już nie podmienia
  assert.equal(worker.storage.entries(CACHE)[abs('shared/data.js')], 'nowe dane');
});

test('fetch z siecią: strona z parametrem zapisana pod swoim adresem; 404 przechodzi bez zapisu', async () => {
  const worker = startWorker({ server: { 'senior/?demo=1': 'senior demo' } });
  assert.equal(await (await worker.request('senior/?demo=1', { mode: 'navigate' })).text(), 'senior demo');
  const missing = await worker.request('shared/nie-ma.js');
  assert.equal(missing.status, 404);
  assert.deepEqual(worker.storage.entries(CACHE), { [abs('senior/?demo=1')]: 'senior demo' });
});

test('fetch bez sieci: kopia z pamięci', async () => {
  const worker = startWorker({ offline: true, caches: { [CACHE]: { 'shared/data.js': 'dane' } } });
  assert.equal(await (await worker.request('shared/data.js')).text(), 'dane');
});

test('nawigacja bez sieci: dokładna kopia, a bez niej ta sama strona widoku bez ?parametru', async () => {
  const caches = { [CACHE]: { './': 'demo', 'senior/': 'senior', 'senior/?demo=1': 'senior w ramce' } };
  const worker = startWorker({ offline: true, caches });
  const page = async (url) => (await worker.request(url, { mode: 'navigate' })).text();
  assert.equal(await page('senior/?demo=1'), 'senior w ramce');
  assert.equal(await page('senior/'), 'senior');
  assert.equal(await page('senior/?utm=qr'), 'senior');
  assert.equal(await page('?x=1'), 'demo');
});

test('bez sieci i bez kopii: błąd sieci (pliki tylko z dokładnym adresem, nieznana strona bez cudzej)', async () => {
  const caches = { [CACHE]: { './': 'demo', 'senior/': 'senior', 'shared/data.js': 'dane' } };
  const worker = startWorker({ offline: true, caches });
  assert.equal((await worker.request('shared/nowy.js')).type, 'error');
  assert.equal((await worker.request('shared/data.js?v=2')).type, 'error');
  assert.equal((await worker.request('senior/inny/', { mode: 'navigate' })).type, 'error');
});

test('poza GET i poza tym źródłem service worker niczego nie obsługuje', async () => {
  const worker = startWorker({ server: { 'senior/': 'senior' } });
  assert.equal(await worker.request('senior/', { method: 'POST' }), null);
  assert.equal(await worker.request('https://cdn.example.org/lib.js'), null);
  assert.equal(await worker.request('http://example.test/bezpieczny-senior/senior/'), null);
  assert.deepEqual(worker.fetched, []);
});
