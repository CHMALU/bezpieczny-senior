import { test, expect } from '@playwright/test';
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { STEP_LABELS } from '../../shared/scenario.js';
import { CLIPS } from '../../shared/voice-clips.js';

// Nagranie ostrzeżenia w ramce widoku demo naprawdę rusza (prawdziwy <audio> w Chromium, zasady autoodtwarzania jak
// w zwykłym Chrome): bez gestu na stronie przeglądarka blokuje dźwięk, a po kliknięciu w panelu albo klawiszu pilota
// ramka (to samo źródło, allow="autoplay") gra. Playwright nie słyszy, więc test sprawdza wynik play() i czas nagrania.
// Wyniki idą przez konsolę: każde page.evaluate i każde sprawdzenie lokatorem w ramce Playwright wykonuje jako gest
// użytkownika w tej ramce (i jej rodzicach), więc przed play() test nie dotyka ramki, a gest na stronie z panelem
// (kliknięcie, klawisz, lokator panelu) to właśnie to, co ma odblokować dźwięk w ramce.
test.use({ launchOptions: { args: ['--autoplay-policy=document-user-activation-required'] } });

const FRAME = `iframe[title="${COPY.demoPhoneSenior}"]`;
const screen = (page, name) => page.frameLocator(FRAME).locator(`[data-screen=${name}]`);
const WARNING = `/audio/${CLIPS[COPY.warningSpeech]}`;

// Każde play() w każdej ramce: „play <adres> <wynik>” (played albo nazwa błędu), a po 0,3 s grania „playing <adres>”.
function recordPlays(page) {
  const log = [];
  page.on('console', (message) => {
    if (/^play(ing)? /.test(message.text())) log.push(message.text().replace(/ http\S+\/audio\//, ' /audio/'));
  });
  return page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function wrapped() {
      const { src } = this;
      const promise = play.call(this);
      promise.then(() => console.log(`play ${src} played`), (error) => console.log(`play ${src} ${error.name}`));
      // Jeden słuchacz na element (odtwarzacz jest jeden na stronę i gra kolejne nagrania).
      if (this.playTick) this.removeEventListener('timeupdate', this.playTick);
      this.playTick = () => {
        if (this.currentTime < 0.3) return;
        this.removeEventListener('timeupdate', this.playTick);
        console.log(`playing ${src}`);
      };
      this.addEventListener('timeupdate', this.playTick);
      return promise;
    };
  }).then(() => log);
}

// Polecenie panelu z drugiej karty (gest Playwrighta tylko w niej): ramka w pierwszej karcie przechodzi do rozmowy.
async function commandFromOtherTab(page, type, payload = {}) {
  const other = await page.context().newPage();
  await other.goto('oferta/');
  await other.evaluate(([t, p]) => new BroadcastChannel('bezpieczny-senior-2').postMessage({ type: t, payload: p }),
    [type, payload]);
  await other.close();
}

let log;

const stepButton = (page, step) =>
  page.getByRole('list', { name: COPY.demoSteps }).getByRole('button', { name: STEP_LABELS[step], exact: true });

test.beforeEach(async ({ page }) => {
  log = await recordPlays(page);
  await page.goto(''); // czeka na load, także ramek
  // Kontrola: bez gestu na tej stronie dźwięk zablokowany, czyli zasady autoodtwarzania działają.
  await commandFromOtherTab(page, 'cmd.goto', { step: 'thread' });
  await expect.poll(() => log).toEqual([`play ${WARNING} NotAllowedError`]);
  await commandFromOtherTab(page, 'cmd.reset');
  await expect(stepButton(page, 'launcher')).toHaveAttribute('aria-current', 'step');
});

async function expectWarningPlays() {
  await expect.poll(() => log.slice(1)).toEqual([`play ${WARNING} played`, `playing ${WARNING}`]);
}

test('kliknięcie w panelu: ostrzeżenie w ramce gra nagranie', async ({ page }) => {
  await stepButton(page, 'thread').click();
  await expectWarningPlays();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
});

test('klawisze pilota na stronie: ostrzeżenie w ramce gra nagranie', async ({ page }) => {
  // 1 = start scenariusza SMS (krok „SMS przychodzi”), dalej pilot: lista wiadomości, rozmowa.
  await page.keyboard.press('1');
  await expect(stepButton(page, 'sms')).toHaveAttribute('aria-current', 'step');
  await page.keyboard.press('PageDown');
  await expect(stepButton(page, 'inbox')).toHaveAttribute('aria-current', 'step');
  expect(log).toHaveLength(1); // jeszcze bez dźwięku
  await page.keyboard.press('PageDown');
  await expectWarningPlays();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
});
