import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { onLongPress } from '../../senior/parts/statusbar.js';

// Zegar na pasku stanu i dokument jako zwykłe EventTarget; czas z mock.timers.
function setup(ms = 2000) {
  mock.timers.enable({ apis: ['setTimeout'] });
  const clock = new EventTarget();
  const doc = new EventTarget();
  let resets = 0;
  onLongPress(clock, ms, () => { resets += 1; }, doc);
  const fire = (target, type) => target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
  return { clock, doc, fire, resets: () => resets };
}

test('przytrzymanie: wywołanie po ms trzymania, jeszcze przed puszczeniem', (t) => {
  const { clock, doc, fire, resets } = setup();
  t.after(() => mock.timers.reset());
  fire(clock, 'pointerdown');
  mock.timers.tick(1999);
  assert.equal(resets(), 0);
  mock.timers.tick(1);
  assert.equal(resets(), 1);
  fire(doc, 'pointerup');
  mock.timers.tick(5000);
  assert.equal(resets(), 1, 'jedno przytrzymanie = jedno wywołanie');
});

test('puszczenie wcześniej (także poza zegarem) nic nie robi', (t) => {
  const { clock, doc, fire, resets } = setup();
  t.after(() => mock.timers.reset());
  fire(clock, 'pointerdown');
  mock.timers.tick(1999);
  fire(doc, 'pointerup');
  mock.timers.tick(5000);
  assert.equal(resets(), 0);
});

test('drugie dotknięcie liczy od nowa; menu kontekstowe na zegarze zablokowane', (t) => {
  const { clock, fire, resets } = setup();
  t.after(() => mock.timers.reset());
  fire(clock, 'pointerdown');
  mock.timers.tick(1500);
  fire(clock, 'pointerdown');
  mock.timers.tick(1500);
  assert.equal(resets(), 0);
  mock.timers.tick(500);
  assert.equal(resets(), 1);
  const menu = new Event('contextmenu', { cancelable: true });
  clock.dispatchEvent(menu);
  assert.equal(menu.defaultPrevented, true);
});

test('przerwany dotyk (pointercancel, np. gest systemu) nic nie robi', (t) => {
  const { clock, fire, resets } = setup();
  t.after(() => mock.timers.reset());
  fire(clock, 'pointerdown');
  mock.timers.tick(1000);
  fire(clock, 'pointercancel');
  mock.timers.tick(5000);
  assert.equal(resets(), 0);
});
