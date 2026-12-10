import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COPY, DAUGHTER, SCAM_SMS, THREADS } from '../../shared/data.js';
import { stateForStep } from '../../shared/scenario.js';
import { renderBanner } from '../../senior/parts/banner.js';
import { renderNavBar } from '../../senior/parts/navbar.js';
import * as inbox from '../../senior/screens/inbox.js';
import * as thread from '../../senior/screens/thread.js';
import * as blocked from '../../senior/screens/blocked.js';
import * as call from '../../senior/screens/call.js';

const env = { demo: true, standalone: false, voiceAvailable: false, now: new Date(2026, 11, 9, 10, 24) };
const text = (html) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');
const at = (route, step = 'thread') => ({ ...stateForStep(step), route });

test('baner: role=status, tytuł, nadawca i przycisk tap-banner; bez banera pusty', () => {
  const html = renderBanner(stateForStep('sms'));
  assert.match(html, /^<div data-banner data-banner-phase="done" role="status"/, 'HTML w stanie końcowym');
  assert.match(html, /<button type="button"[^>]*data-action="tap-banner"/);
  assert.ok(text(html).includes(COPY.bannerTitle));
  assert.ok(text(html).includes(SCAM_SMS.from));
  assert.equal(renderBanner(stateForStep('launcher')), '');
  assert.equal(renderBanner(stateForStep('home')), '');
  assert.equal(renderBanner(stateForStep('thread')), '');
});

// Zwykłe powiadomienie Androida (One UI): wiersz aplikacji, nadawca, treść SMS-a, pod nimi pasek Tarczy.
test('baner jak powiadomienie: wiersz „Wiadomości • teraz” (ozdoba), nadawca, treść SMS-a i pasek Tarczy w tej kolejności', () => {
  assert.equal(COPY.bannerHint, 'Proszę nie otwierać linku.');
  const html = renderBanner(stateForStep('sms'));
  const app = /<span class="banner__app" aria-hidden="true">(?:(?!<\/span><span class="banner__from)[^])*/.exec(html)?.[0];
  assert.ok(app, 'wiersz aplikacji z aria-hidden przed nadawcą');
  assert.match(app, /<svg class="os-icon"/, 'ikona naszych Wiadomości jak w doku');
  assert.ok(text(app).includes(COPY.inboxTitle) && text(app).includes('•') && text(app).includes(COPY.justNow));
  const from = /<span class="banner__from">([^<]*)<\/span>/.exec(html)?.[1];
  assert.equal(from, SCAM_SMS.from);
  const body = /<span class="banner__text">([^<]*)<\/span>/.exec(html)?.[1];
  assert.equal(body, SCAM_SMS.text, 'treść SMS-a zwykłym tekstem (skraca ją CSS)');
  const order = [COPY.inboxTitle, SCAM_SMS.from, SCAM_SMS.text, COPY.bannerScanning, COPY.bannerTitle, COPY.bannerHint]
    .map((part) => html.indexOf(part));
  assert.ok(order.every((i, n) => i >= 0 && (n === 0 || i > order[n - 1])), `kolejność: ${order}`);
});

test('baner: jeden przycisk, link tylko tekstem (bez a[href] i bez osobnego przycisku), unikalne identyfikatory SVG', () => {
  const html = renderBanner(stateForStep('sms'));
  assert.equal(html.match(/<button\b/g).length, 1);
  assert.doesNotMatch(html, /<a\b|href=/);
  assert.ok(html.includes(SCAM_SMS.link));
  // Ikona Wiadomości jest też w doku pulpitu: baner ma własne identyfikatory gradientów.
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length > 0);
  for (const id of ids) assert.doesNotMatch(id, /^os-msg-(face|shadow|bubble|glyph)$/, id);
});

test('baner: znacznik ⚠ i wynik w kolorze oszustwa, faza sprawdzania z tarczą (pod tekstem pasek postępu)', () => {
  const html = renderBanner(stateForStep('sms'));
  const scanning = /<span class="banner__scanning">(?:(?!<span class="banner__result)[^])*/.exec(html)?.[0] ?? '';
  const result = /<span class="banner__result">[^]*/.exec(html)?.[0] ?? '';
  assert.match(scanning, /class="mark/, 'znak tarczy');
  assert.ok(text(scanning).includes(COPY.bannerScanning));
  assert.match(scanning, /banner__progress/);
  assert.match(result, /icon--warning|class="icon/, 'znacznik ⚠');
  assert.ok(text(result).includes(COPY.bannerTitle) && text(result).includes(COPY.bannerHint));
});

test('baner ma też tekst fazy sprawdzania (pokazywany przez app.js przez SCAN_MS)', () => {
  assert.equal(COPY.bannerScanning, 'Tarcza sprawdza wiadomość…');
  assert.ok(text(renderBanner(stateForStep('sms'))).includes(COPY.bannerScanning));
});

test('lista: oszustwo na górze z etykietą tekstową, pod nim zwykłe rozmowy', () => {
  const html = inbox.render(stateForStep('inbox'), env);
  assert.match(html, /^<section data-screen="inbox"/);
  const ids = [...html.matchAll(/data-thread="([\w-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, [SCAM_SMS.id, ...THREADS.map((t) => t.id)]);
  const scam = /<li[^>]*data-thread="scam-inpost"[^]*?<\/li>/.exec(html)[0];
  assert.ok(text(scam).includes(COPY.suspiciousLabel));
  assert.match(scam, /<svg[^>]*icon--warning/, 'etykieta z ikoną ⚠, nie tylko kolor');
  assert.match(scam, /data-action="open-thread" data-id="scam-inpost"/);
  for (const t of THREADS) assert.ok(text(html).includes(t.text), t.id);
});

test('lista: kółka z inicjałem kontaktu, podejrzany nadawca z tarczą, nieprzeczytana z licznikiem', () => {
  const html = inbox.render(stateForStep('inbox'), env);
  const li = (id) => new RegExp(`<li[^>]*data-thread="${id}"[^]*?</li>`).exec(html)[0];
  assert.match(li(SCAM_SMS.id), /class="avatar avatar--scam"/);
  assert.match(li(SCAM_SMS.id), /is-unread/);
  assert.ok(text(/<span class="thread-item__count">[^]*?<\/span><\/span>/.exec(li(SCAM_SMS.id))[0]).includes(COPY.unread));
  for (const t of THREADS) {
    assert.match(li(t.id), new RegExp(`class="avatar avatar--${t.tint}"[^>]*>${t.name[0]}<`), t.id);
    assert.doesNotMatch(li(t.id), /thread-item__count/, t.id);
  }
  assert.ok(text(html).includes(COPY.inboxShield));
  const read = inbox.render({ ...stateForStep('inbox'), sms: 'read' }, env);
  assert.doesNotMatch(read, /thread-item__count/);
});

test('wspólne Wiadomości: źródło każdej rozmowy (rodzina przez WhatsApp, reszta i oszustwo przez SMS)', () => {
  assert.deepEqual(Object.fromEntries(THREADS.map((t) => [t.id, t.source])), {
    anna: 'WhatsApp', kuba: 'WhatsApp', przychodnia: 'SMS', apteka: 'SMS', basia: 'SMS', spoldzielnia: 'SMS',
  });
  assert.equal(THREADS[0].id, 'anna', 'Anna najnowsza (pierwsza pod oszustwem; cel Pomocnika)');
  assert.equal(SCAM_SMS.source, 'SMS');
});

test('lista: tytuł „Wiadomości”, podtytuł o SMS i WhatsAppie, przy każdej rozmowie etykieta źródła (tekst)', () => {
  const html = inbox.render(stateForStep('inbox'), env);
  assert.equal(text(/<h1[^>]*>[^]*?<\/h1>/.exec(html)[0]).trim(), COPY.inboxTitle);
  assert.ok(text(html).includes(COPY.inboxSources));
  const source = (id) => {
    const li = new RegExp(`<li[^>]*data-thread="${id}"[^]*?</li>`).exec(html)[0];
    return text(/<span[^>]*data-source[^>]*>[^]*?<\/span>/.exec(li)?.[0] ?? '').trim();
  };
  assert.equal(source(SCAM_SMS.id), SCAM_SMS.source);
  for (const t of THREADS) assert.equal(source(t.id), t.source, t.id);
  assert.doesNotMatch(html, /<img\b/, 'bez logo');
});

test('rozmowa: etykieta źródła przy dymku (oszustwo i zwykłe rozmowy)', () => {
  const source = (html) => text(/<span[^>]*data-source[^>]*>[^]*?<\/span>/.exec(html)?.[0] ?? '').trim();
  assert.equal(source(thread.render(stateForStep('thread'), env)), SCAM_SMS.source);
  for (const t of THREADS) assert.equal(source(thread.render(at(`#/thread/${t.id}`, 'inbox'), env)), t.source, t.id);
});

test('lista: bez SMS-a i po usunięciu nie ma rozmowy oszustwa; komunikat tylko przy toast', () => {
  for (const state of [stateForStep('home'), stateForStep('reported')]) {
    assert.ok(!inbox.render({ ...state, route: '#/inbox' }, env).includes('data-thread="scam-inpost"'));
  }
  assert.ok(text(inbox.render(stateForStep('reported'), env)).includes(COPY.reportedText));
  assert.ok(!text(inbox.render({ ...stateForStep('reported'), toast: null }, env)).includes(COPY.reportedText));
  assert.ok(!text(inbox.render(stateForStep('inbox'), env)).includes(COPY.reportedText));
  assert.equal(inbox.TOAST_MS, 8000);
});

test('rozmowa oszustwa: karta ostrzeżenia nad dymkiem, link jako przycisk tap-link, bez a[href]', () => {
  const html = thread.render(stateForStep('thread'), env);
  assert.match(html, /^<section data-screen="thread"/);
  const card = html.indexOf(COPY.warningTitle);
  const bubble = html.indexOf('data-bubble');
  assert.ok(card > 0 && bubble > card, 'karta nad dymkiem');
  for (const reason of COPY.reasons) assert.ok(text(html).includes(reason));
  assert.ok(text(html).includes(SCAM_SMS.text), 'pełna treść SMS-a w dymku');
  const link = new RegExp(`<button type="button" class="link-struck" data-action="tap-link">[^]*?${SCAM_SMS.link}`);
  assert.match(html, link);
  assert.doesNotMatch(html, /<a\b|href=|<form|<input/);
  for (const action of ['call-anna', 'delete-report', 'back']) {
    assert.match(html, new RegExp(`data-action="${action}"`));
  }
});

test('karta ostrzeżenia: trzy sprawdzenia w stanie końcowym, każde z tekstem „sprawdzam…” i wynikiem', () => {
  assert.deepEqual(COPY.checks.map((c) => c.done), COPY.reasons);
  assert.deepEqual(COPY.checks.map((c) => c.pending),
    ['Sprawdzam link…', 'Sprawdzam listę ostrzeżeń CERT…', 'Sprawdzam treść wiadomości…']);
  const html = thread.render(stateForStep('thread'), env);
  const rows = [...html.matchAll(/<li[^>]*data-check="(\d)"[^>]*>[^]*?<\/li>/g)];
  assert.deepEqual(rows.map((m) => m[1]), ['0', '1', '2']);
  for (const [i, [row]] of rows.entries()) {
    assert.match(row, /data-check-state="done"/, `sprawdzenie ${i}`);
    assert.ok(text(row).includes(COPY.checks[i].pending) && text(row).includes(COPY.checks[i].done), `sprawdzenie ${i}`);
  }
});

test('rozmowa oszustwa: 🔊 „Przeczytaj” w karcie Tarczy (czyta ostrzeżenie), tylko gdy jest polski głos', () => {
  assert.ok(!thread.render(stateForStep('thread'), env).includes('data-action="speak"'));
  const html = thread.render(stateForStep('thread'), { ...env, voiceAvailable: true });
  const card = /<div class="warning" data-warning>[^]*?<\/ul>/.exec(html)[0];
  const speak = /<button type="button"[^>]*data-action="speak">[^]*?<\/button>/.exec(card)?.[0];
  assert.ok(speak, 'przycisk w karcie ostrzeżenia');
  assert.ok(card.indexOf('data-action="speak"') < card.indexOf(COPY.warningTitle), 'w nagłówku karty, nad tytułem');
  assert.match(speak, /<svg[^>]*aria-hidden="true"/, 'z ikoną');
  assert.equal(text(speak).trim(), COPY.btnSpeak);
  for (const t of THREADS) {
    const plain = thread.render(at(`#/thread/${t.id}`, 'inbox'), { ...env, voiceAvailable: true });
    assert.ok(!plain.includes('data-action="speak"'), `zwykła rozmowa ${t.id} bez 🔊`);
  }
});

test('rozmowa jak w aplikacji do SMS-ów: pasek z „Wróć”, kółkiem i nadawcą (numer tylko tam), dół bez pola do pisania', () => {
  const html = thread.render(stateForStep('thread'), env);
  const bar = /<header class="appbar">[^]*?<\/header>/.exec(html)[0];
  assert.ok(bar.indexOf('data-action="back"') < bar.indexOf('avatar--scam'), '„Wróć”, potem kółko z tarczą');
  assert.equal(text(/<h1[^>]*>[^]*?<\/h1>/.exec(bar)[0]).trim(), SCAM_SMS.from);
  assert.ok(text(bar).includes(COPY.notInContacts));
  assert.equal(html.split(SCAM_SMS.from).length, 2, 'numer nadawcy raz, w pasku u góry');
  assert.ok(text(html).includes(COPY.today), 'separator dnia');
  const bottom = /<div class="conv__bottom">[^]*$/.exec(html)[0];
  assert.ok(text(bottom).includes(COPY.noReply));
  assert.ok(bottom.indexOf('data-action="call-anna"') >= 0 && bottom.indexOf('data-action="delete-report"') >= 0);
  assert.doesNotMatch(html, /<input|<textarea|contenteditable/);
  const anna = thread.render(at('#/thread/anna', 'inbox'), env);
  const annaBottom = /<div class="conv__bottom[^"]*">[^]*$/.exec(anna)[0];
  assert.match(annaBottom, /data-action="add-photo" data-guide-target="add-photo"/, '„Dodaj zdjęcie” na dole, cel Pomocnika');
  assert.ok(text(anna).includes(THREADS[0].day) && text(anna).includes(THREADS[0].clock), 'dzień i godzina');
  assert.ok(!text(anna).includes(COPY.noReply));
  const sent = thread.render({ ...at('#/thread/anna', 'inbox'), photoSent: 'kwiaty' }, env);
  assert.ok(sent.indexOf('data-sent-photo') > sent.indexOf('data-bubble') && sent.indexOf('data-sent-photo') < sent.indexOf('conv__bottom'),
    'wysłane zdjęcie pod wiadomością Anny, nad dołem');
});

test('zwykła rozmowa: dymki starszych wiadomości i ostatniej, bez ostrzeżenia i bez „Usuń i zgłoś”', () => {
  for (const t of THREADS) {
    const html = thread.render(at(`#/thread/${t.id}`, 'inbox'), env);
    assert.equal(html.match(/data-bubble/g).length, 1 + (t.earlier?.length ?? 0), t.id);
    assert.ok(html.lastIndexOf('data-bubble') < html.indexOf(t.text), `${t.id}: ostatnia wiadomość w ostatnim dymku`);
    assert.ok(text(html).includes(t.text) && text(html).includes(t.name), t.id);
    assert.ok(!html.includes(COPY.warningTitle) && !html.includes('delete-report'), t.id);
  }
  // Z Anną starsze wiadomości w obie strony, separator dnia raz na dzień.
  const anna = thread.render(at('#/thread/anna', 'inbox'), env);
  assert.equal(anna.match(/class="msg msg--out"/g).length, THREADS[0].earlier.filter((m) => m.out).length);
  assert.deepEqual([...anna.matchAll(/<p class="conv__day">([^<]*)</g)].map((m) => m[1]), ['Poniedziałek', 'Wczoraj']);
  assert.ok(thread.hasThread('scam-inpost') && thread.hasThread('anna') && thread.hasThread('przychodnia'));
  assert.ok(!thread.hasThread('nieznana') && !thread.hasThread(''));
});

test('blokada: tytuł, tekst, trzy przyciski, czerwone tło całego ekranu', () => {
  const html = blocked.render(stateForStep('blocked'), env);
  assert.match(html, /^<section data-screen="blocked"/);
  assert.ok(text(html).includes(COPY.blockTitle) && text(html).includes(COPY.blockText));
  for (const action of ['call-anna', 'delete-report', 'back']) {
    assert.match(html, new RegExp(`data-action="${action}"`));
  }
  assert.equal(blocked.surface, 'danger');
});

test('połączenie: Anna, „Łączenie…”, potem licznik od 00:00', () => {
  const html = call.render(stateForStep('call'), env);
  assert.match(html, /^<section data-screen="call"/);
  assert.ok(text(html).includes(DAUGHTER.label) && text(html).includes(COPY.callConnecting));
  assert.match(html, /data-action="hang-up"/);
  assert.equal(call.CONNECT_MS, 2000);
  assert.equal(call.callStatus(0), COPY.callConnecting);
  assert.equal(call.callStatus(call.CONNECT_MS - 1), COPY.callConnecting);
  assert.equal(call.callStatus(call.CONNECT_MS), '00:00');
  assert.equal(call.callStatus(call.CONNECT_MS + 999), '00:00');
  assert.equal(call.callStatus(call.CONNECT_MS + 1000), '00:01');
  assert.equal(call.callStatus(call.CONNECT_MS + 65_000), '01:05');
});

test('pasek nawigacji: nav „Nawigacja”, od lewej ozdoba „ostatnie aplikacje”, „Ekran główny” i „Wstecz” (same ikony)', () => {
  assert.deepEqual([COPY.navLabel, COPY.navHome, COPY.navBack], ['Nawigacja', 'Ekran główny', 'Wstecz']);
  const html = renderNavBar();
  assert.match(html, new RegExp(`^<nav [^>]*aria-label="${COPY.navLabel}"`));
  const buttons = [...html.matchAll(/<button\b[^>]*>[^]*?<\/button>/g)].map(([b]) => b);
  assert.equal(buttons.length, 2);
  const [home, back] = buttons;
  assert.match(home, /data-action="nav-home"/);
  assert.match(home, new RegExp(`aria-label="${COPY.navHome}"`));
  assert.match(back, /data-action="nav-back"/);
  assert.match(back, new RegExp(`aria-label="${COPY.navBack}"`));
  for (const button of buttons) {
    assert.equal(text(button).trim(), '', 'bez podpisu (imitacja paska systemu)');
    assert.match(button, /<svg[^>]*aria-hidden="true"/);
  }
  // „Ostatnie aplikacje” przed przyciskami: tylko ozdoba, bez akcji, ukryta przed czytnikiem ekranu.
  const recent = html.slice(html.indexOf('>') + 1, html.indexOf('<button'));
  assert.match(recent, /^<span [^>]*aria-hidden="true"[^>]*><svg/);
  assert.equal(html.match(/data-action=/g).length, 2);
});
