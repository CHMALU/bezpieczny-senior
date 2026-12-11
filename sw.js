// Service worker (zwykły skrypt, nie moduł): po jednej wizycie widok demo i aplikacja seniora działają bez internetu
// (Wi-Fi w sali bywa zawodne). Instalacja zapisuje komplet plików strony (ASSETS: adresy względem tego pliku; test
// tests/unit/sw-assets.test.mjs pilnuje, żeby lista była pełna). Zapytania GET z tej samej strony: najpierw sieć
// (prototyp jeszcze się zmienia, telefony mają dostać nową wersję), a jej odpowiedź od razu odświeża kopię w pamięci;
// bez sieci albo gdy sieć nie odpowie w NETWORK_WAIT_MS, kopia z pamięci. Przy każdym wdrożeniu zmiany plików podbić
// numer w CACHE (README): instalacja pobiera wtedy cały komplet na nowo, a aktywacja kasuje poprzednią wersję.
const CACHE = "bs-v25";
const ASSETS = [
  "./",
  "./index.html",
  "./sw.js",
  "./demo/demo.css",
  "./demo/demo.js",
  "./demo/layout.js",
  "./firma/",
  "./firma/index.html",
  "./firma/firma.css",
  "./firma/firma.js",
  "./firma/data.js",
  "./senior/",
  "./senior/index.html",
  "./senior/manifest.webmanifest",
  "./senior/app.js",
  "./senior/senior.css",
  "./senior/home.css",
  "./senior/sms.css",
  "./senior/motion.css",
  "./senior/motion.js",
  "./senior/antyai.css",
  "./senior/feed.css",
  "./senior/remote.css",
  "./senior/parts/remote.js",
  "./shared/remote.js",
  "./shared/data-zdalna.js",
  "./senior/parts/antyai.js",
  "./senior/parts/feed-art.js",
  "./senior/screens/antyai-settings.js",
  "./senior/screens/feed.js",
  "./shared/data-antyai.js",
  "./shared/data-home.js",
  "./shared/scenario-antyai.js",
  "./senior/assets/pulpit.jpg",
  "./senior/assets/pulpit-tlo.jpg",
  "./senior/parts/appbar.js",
  "./senior/parts/banner.js",
  "./senior/parts/button.js",
  "./senior/parts/guide.js",
  "./senior/parts/icons.js",
  "./senior/parts/navbar.js",
  "./senior/parts/photos.js",
  "./senior/parts/scan.js",
  "./senior/parts/statusbar.js",
  "./senior/screens/blocked.js",
  "./senior/screens/call.js",
  "./senior/screens/gallery.js",
  "./senior/screens/helper.js",
  "./senior/screens/home.js",
  "./senior/screens/inbox.js",
  "./senior/screens/launcher.js",
  "./senior/screens/start.js",
  "./senior/screens/thread.js",
  "./oferta/",
  "./oferta/index.html",
  "./oferta/oferta.css",
  "./oferta/oferta.js",
  "./oferta/img/home.webp",
  "./oferta/img/thread.webp",
  "./oferta/img/guide.webp",
  "./oferta/img/ai-video.webp",
  "./oferta/img/anna-notices.webp",
  "./oferta/img/sms.webp",
  "./oferta/img/blocked.webp",
  "./oferta/img/anna-call.webp",
  "./oferta/img/consent.webp",
  "./oferta/img/strip.webp",
  "./oferta/img/mirror.webp",
  "./rodzina/",
  "./rodzina/index.html",
  "./rodzina/ekran.html",
  "./rodzina/mirror.js",
  "./rodzina/app.js",
  "./rodzina/state.js",
  "./rodzina/rodzina.css",
  "./shared/bus.js",
  "./shared/data.js",
  "./shared/data-rodzina.js",
  "./shared/keys.js",
  "./shared/scenario.js",
  "./shared/voice.js",
  "./shared/voice-clips.js",
  "./shared/tokens.css",
  "./shared/fonts.css",
  "./shared/fonts/atkinson-hyperlegible-next-latin.woff2",
  "./shared/fonts/atkinson-hyperlegible-next-latin-ext.woff2",
  "./shared/fonts/OFL.txt",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./audio/uwaga-to-wyglada-na-d71d7966.mp3",
  "./audio/uwaga-ten-film-moze-6edb42a1.mp3",
  "./audio/dobrze-wyslemy-zdjecie-annie-252e8fa6.mp3",
  "./audio/prosze-dotknac-ikony-wiadomosci-42e4bfcb.mp3",
  "./audio/prosze-dotknac-rozmowy-z-75262596.mp3",
  "./audio/prosze-dotknac-przycisku-dodaj-c1ca03b0.mp3",
  "./audio/prosze-wybrac-zdjecie-kwiatow-b063005e.mp3",
  "./audio/prosze-dotknac-wyslij-003c5453.mp3",
  "./audio/gotowe-zdjecie-poszlo-do-c7778c6f.mp3"
];

// Pod adresem chmalu.github.io są też inne strony z własnymi pamięciami: kasujemy tylko swoje starsze wersje.
const OUR_CACHE = /^bs-v\d+$/;

// Wi-Fi w sali bywa podłączone, ale martwe: bez limitu każdy plik czekałby na limit czasu przeglądarki. Gdy jest
// kopia, sieć ma tyle czasu na odpowiedź, potem strona dostaje kopię (bez kopii czekamy na sieć do końca).
const NETWORK_WAIT_MS = 3000;

// cache: "reload": komplet prosto z serwera, a nie starsze kopie z pamięci HTTP przeglądarki. Brak któregoś pliku
// przerywa instalację (zostaje poprzedni service worker). Nowa wersja przejmuje strony od razu (i tak najpierw pyta
// sieć).
self.addEventListener("install", (event) => {
  const requests = ASSETS.map((url) => new Request(new URL(url, self.location.href), { cache: "reload" }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  const stale = (key) => OUR_CACHE.test(key) && key !== CACHE;
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter(stale).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

// Inne metody i inne źródła przechodzą bez service workera.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(event));
});

// Odpowiedź z sieci idzie do strony, a jej kopia do pamięci. cache: "no-cache": sieć zawsze pyta serwer (ETag daje
// tanie 304), zamiast brać do 10 minut starą kopię z pamięci HTTP (GitHub Pages: max-age=600) i nadpisywać nią
// świeży komplet z instalacji. Zapytanie nawigacji z init przeglądarka przyjmuje (tryb navigate zmienia się na
// same-origin). Zapisujemy tylko pełne odpowiedzi 200 bez przekierowania (przekierowanej odpowiedzi z pamięci
// nawigacja nie przyjmie); 404 i inne przechodzą bez zapisu. Zapis idzie pod waitUntil od razu, a nie po odpowiedzi
// sieci: gdy stronie odpowie już kopia, późniejsze waitUntil byłoby za późno, a sieć ma i tak dokończyć i odświeżyć
// kopię. Bez AbortSignal.timeout: ucięłoby też wolno płynącą treść dużego pliku (np. pulpit.jpg).
async function networkFirst(event) {
  const { request } = event;
  let copy = null;
  const network = fetch(request, { cache: "no-cache" }).then((response) => {
    if (response.status === 200 && !response.redirected) copy = response.clone();
    return response;
  });
  event.waitUntil(network.then(async () => {
    if (copy) await (await caches.open(CACHE)).put(request, copy);
  }, () => {}));
  const cached = await fromCache(request);
  if (!cached) return network.catch(() => Response.error());
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(cached), NETWORK_WAIT_MS);
    network.then((response) => {
      clearTimeout(timer);
      resolve(response);
    }, () => {
      clearTimeout(timer);
      resolve(cached);
    });
  });
}

// Kopia spod tego samego adresu, a strona z innym ?parametrem (np. senior/?demo albo z kodu QR) dostaje zapisaną
// stronę z tej samej ścieżki; bez kopii undefined (bez sieci strona dostaje wtedy błąd sieci, jak bez service
// workera). Plik nie dostaje cudzej treści, a nieznana strona nie dostaje strony spod innej ścieżki (względne adresy
// CSS i skryptów by się rozjechały).
async function fromCache(request) {
  const cache = await caches.open(CACHE);
  const exact = await cache.match(request);
  if (exact) return exact;
  return request.mode === "navigate" ? cache.match(request, { ignoreSearch: true }) : undefined;
}
