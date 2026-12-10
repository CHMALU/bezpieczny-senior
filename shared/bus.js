// Magistrala między aplikacją seniora a widokiem demo (panel prezentera, tablica zdarzeń) przez BroadcastChannel.
// Wiadomość ma kształt { type, payload }.

// Nazwa z numerem: karty otwarte na starszej wersji (np. rano) nasłuchują starej nazwy i nie dostają poleceń panelu
// (inaczej czytały ostrzeżenie starym głosem razem z nową kartą).
export const CHANNEL = 'bezpieczny-senior-2';

// Zdarzenia wysyła aplikacja seniora. Nie niosą treści SMS-a ani numeru nadawcy.
export const EV = {
  SMS_SUSPICIOUS: 'alert.sms-suspicious', LINK_BLOCKED: 'alert.link-blocked', CALL_STARTED: 'call.started',
  SMS_REPORTED: 'alert.sms-reported', RESET: 'scenario.reset', STEP: 'scenario.step',
  PHOTO_SENT: 'helper.photo-sent', // Pomocnik: zdjęcie poszło do Anny (dla telefonu Anny, bez zdjęcia)
  // Tryb Anty-AI: seniorka dotknęła „Zapytaj rodzinę” przy reklamie (payload tylko { type, kind, at }).
  AI_ASK_FAMILY: 'antyai.ask-family',
};

// Polecenia wysyła panel prezentera. SYNC: prośba o bieżący krok (aplikacja odpowiada zdarzeniem STEP), gdy panel
// mógł przegapić jej zdarzenie startowe.
export const CMD = {
  GOTO: 'cmd.goto', NEXT: 'cmd.next', PREV: 'cmd.prev', RESET: 'cmd.reset', VOICE: 'cmd.voice', SYNC: 'cmd.sync',
};

export function createBus(factory = (name) => new BroadcastChannel(name)) {
  const channel = factory(CHANNEL);
  const handlers = new Map();

  channel.onmessage = ({ data }) => {
    const { type, payload } = data ?? {};
    for (const handler of [...(handlers.get(type) ?? [])]) handler(payload ?? {});
  };

  return {
    emit(type, payload = {}) {
      channel.postMessage({ type, payload });
    },
    on(type, handler) {
      if (!handlers.has(type)) handlers.set(type, new Set());
      handlers.get(type).add(handler);
      return () => handlers.get(type)?.delete(handler);
    },
    close() {
      handlers.clear();
      channel.close();
    },
  };
}
