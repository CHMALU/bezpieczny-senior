// Stan aplikacji rodziny (telefon Anny): czysta funkcja zdarzeń magistrali i dotknięć, bez DOM-u (test w Node).
// Ze zdarzenia bierzemy tylko typ i rodzaj oszustwa (scamType); treści SMS-a ani numeru nadawcy zdarzenia nie niosą,
// a stan i tak by ich nie przepisał.
import { EV } from '../shared/bus.js';
import { NOTICE_TEXT, NOTICE_TITLE, WEEK_START, scamLabel } from '../shared/data-rodzina.js';
import { REMOTE_EV } from '../shared/remote.js';

// Zdarzenia spoza kroku 1 (dodają je inne części prototypu): łapane po samym typie.
export const EXTRA_EV = { ANTYAI_ASK: 'antyai.ask-family', PHOTO_SENT: 'helper.photo-sent' };

// Typ zdarzenia → rodzaj powiadomienia.
const NOTICE_KIND = {
  [EV.SMS_SUSPICIOUS]: 'sms', [EV.LINK_BLOCKED]: 'link', [EV.SMS_REPORTED]: 'reported',
  [EXTRA_EV.ANTYAI_ASK]: 'antyai', [EXTRA_EV.PHOTO_SENT]: 'photo',
};
export const LISTENED = [...Object.keys(NOTICE_KIND), EV.CALL_STARTED, EV.STEP, EV.RESET, REMOTE_EV.ANSWER, REMOTE_EV.END];

export function initialFamilyState() {
  // remote: zdalna pomoc (shared/remote.js): idle, asking (prośba wysłana), declined, active (podgląd ekranu), ended.
  return { notices: [], week: { ...WEEK_START }, call: null, remote: 'idle', seq: 0 };
}

// Powiadomienie: id rośnie (nowe na górze listy), ten sam rodzaj w rundzie zastępuje poprzedni (np. kilka razy
// blokada przy skakaniu krokami panelu), czas z zdarzenia albo teraz.
function addNotice(state, kind, payload) {
  const seq = state.seq + 1;
  const args = [scamLabel(payload.scamType), payload.kind];
  const notice = { id: seq, kind, title: NOTICE_TITLE[kind](...args), text: NOTICE_TEXT[kind](...args),
    at: payload.at ?? null };
  return { ...state, seq, notices: [notice, ...state.notices.filter((n) => n.kind !== kind)] };
}

function bumpWeek(state, kind) {
  const week = { ...state.week };
  if (kind === 'sms') {
    week.checked += 1;
    week.stopped += 1;
  }
  if (kind === 'photo') week.helper += 1;
  return { ...state, week };
}

// action: { type, payload } (zdarzenie magistrali albo akcja interfejsu: answer, hangUp, callMama, remoteHelp,
// remoteEnd). Zdalna pomoc: prośba tylko, gdy nie czeka już na odpowiedź i sesja nie trwa; odpowiedź mamy liczy się
// tylko na wysłaną prośbę; koniec z którejkolwiek strony → ended.
export function familyReduce(state, { type, payload = {} }) {
  if (Object.hasOwn(NOTICE_KIND, type)) {
    const kind = NOTICE_KIND[type];
    return bumpWeek(addNotice(state, kind, payload), kind);
  }
  switch (type) {
    case EV.CALL_STARTED:
      // Mama dzwoni; trwające połączenie (np. Anna właśnie dzwoni) zostaje.
      return state.call ? state : { ...state, call: { from: 'mama', mode: 'incoming', afterScam: !!payload.afterScam,
        scamType: payload.scamType ?? null } };
    case EV.STEP:
      // Aplikacja seniora zgłasza krok po każdej zmianie: inny niż „call” = mama się rozłączyła.
      return state.call?.from === 'mama' && payload.step !== 'call' ? { ...state, call: null } : state;
    case EV.RESET:
      return initialFamilyState();
    case 'answer':
      return state.call?.mode === 'incoming' ? { ...state, call: { ...state.call, mode: 'active' } } : state;
    case 'hangUp':
      return { ...state, call: null };
    case 'callMama':
      return state.call ? state : { ...state, call: { from: 'anna', mode: 'outgoing', afterScam: false, scamType: null } };
    case 'remoteHelp':
      return state.remote === 'asking' || state.remote === 'active' ? state : { ...state, remote: 'asking' };
    case REMOTE_EV.ANSWER:
      return state.remote === 'asking' ? { ...state, remote: payload.accepted === true ? 'active' : 'declined' } : state;
    case REMOTE_EV.END:
    case 'remoteEnd':
      return state.remote === 'active' || state.remote === 'asking' ? { ...state, remote: 'ended' } : state;
    default:
      return state;
  }
}
