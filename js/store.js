import { thisMonth, today, addYm, uid } from './util.js';

const KEY = 'finanztracker.data', PLACE = 'finanztracker.ort', API = 'finanztracker.apikey', SHOW = 'finanztracker.showcase', SHOW_PLACE = 'finanztracker.showcase.ort';

export const COLORS = [['Grün', '#2E7D4F'], ['Ocker', '#C08410'], ['Petrol', '#1286A6'], ['Indigo', '#5A4FC4'], ['Kupfer', '#B8522A'], ['Mauve', '#A64C9C'], ['Oliv', '#7C8F1E'], ['Stahlblau', '#3E6FB0']];

// Vor diesem Monat zählt nichts mit.
const START = '2027-01';
const startMonth = (ym = thisMonth()) => ym > START ? ym : START;

export const newItem = (fields, ym) => ({ id: uid(), end: null, vers: [{ from: ym, name: '', amount: 0, every: 1, start: 0, spread: true, paused: false, ...fields }] });

export function fresh() {
  const ym = startMonth();
  const group = (name, items) => ({ id: uid(), name, end: null, items: items.map(name => newItem({ name }, ym)) });
  const cat = (id, name, i) => ({ id, name, color: COLORS[i][1], gone: false, limits: [{ from: ym, amount: 0 }] });
  return {
    v: 2, start: ym, since: today(),
    salary: [{ from: ym, amount: 0 }],
    groups: [
      group('Wohnung', ['Miete', 'Strom', 'Heizung']),
      group('Versicherung', ['Haftpflicht', 'Hausrat']),
      group('Internet & Telefon', ['Internet', 'Handy']),
      group('Abos', ['Streaming', 'Musik']),
      group('Mobilität', ['Fahrkarte']),
      group('Sonstiges', ['Rundfunkbeitrag'])
    ],
    cats: [['food', 'Lebensmittel & Drogerie'], ['free', 'Freizeit'], ['rest', 'Restaurant & Kultur'], ['tech', 'Technik & Gaming'], ['book', 'Bücher & Manga'], ['wear', 'Kleidung & Shopping'], ['home', 'Haushalt & Einrichtung']].map(([id, n], i) => cat(id, n, i)),
    tx: [],
    invest: {}, account: 0, etf: 0, stocks: 0, wishes: [],
    closed: addYm(ym, -1), lastBackup: null, remind: true, analysis: null
  };
}

const YM = /^\d{4}-(0[1-9]|1[0-2])$/, DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Fassung 1 begann im Dezember 2026 und hatte zwei Beispielkäufe. Eigene Eingaben gelten danach ab dem Start. */
function upgrade(raw) {
  if (raw?.v !== 1) return raw;
  const start = startMonth(raw.start);
  const move = vers => vers.filter((v, i) => v.from > start || !(vers[i + 1]?.from <= start)).map(v => v.from < start ? { ...v, from: start } : v);
  return {
    ...raw, v: 2, start, tx: raw.tx.filter(t => !t.demo), salary: move(raw.salary),
    groups: raw.groups.map(g => ({ ...g, items: g.items.map(i => ({ ...i, vers: move(i.vers) })) })),
    cats: raw.cats.map(c => ({ ...c, limits: move(c.limits) })),
    closed: raw.closed < addYm(start, -1) ? addYm(start, -1) : raw.closed
  };
}

/** Prüft und säubert Daten aus Speicher oder Sicherung. Wirft, wenn es keine Finanztracker-Daten sind. */
export function normalize(input) {
  const fail = why => { throw new Error('Ungültige Daten: ' + why); };
  if (!input || typeof input !== 'object' || ![1, 2].includes(input.v)) fail('Format');
  for (const k of ['salary', 'groups', 'cats', 'tx', 'wishes']) if (!Array.isArray(input[k])) fail(k);
  const raw = upgrade(input);
  const money = n => Number.isFinite(n) && n >= 0 ? Math.round(n) : fail('Betrag');
  const ym = s => YM.test(s) ? s : fail('Monat');
  const date = s => DATE.test(s) ? s : fail('Datum');
  const text = s => typeof s === 'string' ? s.slice(0, 300) : fail('Text');
  const id = s => typeof s === 'string' && s ? s : fail('Kennung');
  const vers = (list, f) => Array.isArray(list) && list.length ? list.map(v => ({ from: ym(v.from), ...f(v) })).sort((a, b) => a.from < b.from ? -1 : 1) : fail('Verlauf');
  const amount = v => ({ amount: money(v.amount) });
  const end = s => s ? ym(s) : null, opt = s => typeof s === 'string' ? s : null;
  return {
    v: 2, start: ym(raw.start), since: date(raw.since),
    salary: vers(raw.salary, amount),
    groups: raw.groups.map(g => ({
      id: id(g.id), name: text(g.name), end: end(g.end),
      items: (Array.isArray(g.items) ? g.items : fail('Posten')).map(i => ({
        id: id(i.id), end: end(i.end),
        vers: vers(i.vers, v => ({ name: text(v.name), amount: money(v.amount), every: [1, 3, 12].includes(v.every) ? v.every : 1, start: Number.isInteger(v.start) && v.start >= 0 && v.start < 12 ? v.start : 0, spread: !!v.spread, paused: !!v.paused }))
      }))
    })),
    cats: raw.cats.map(c => ({ id: id(c.id), name: text(c.name), color: /^#[0-9A-Fa-f]{6}$/.test(c.color) ? c.color : COLORS[7][1], gone: !!c.gone, limits: vers(c.limits, amount) })),
    tx: raw.tx.map(t => ({
      id: id(t.id), type: ['buy', 'in', 'waste'].includes(t.type) ? t.type : fail('Buchung'), date: date(t.date), title: text(t.title), amount: money(t.amount),
      cat: raw.cats.some(c => c.id === t.cat) ? t.cat : null, art: opt(t.art), kind: opt(t.kind), later: !!t.later,
      rate: [0, 1, 2].includes(t.rate) ? t.rate : null, uses: Number.isInteger(t.uses) && t.uses > 0 ? t.uses : 0
    })),
    invest: Object.fromEntries(Object.entries(raw.invest || {}).map(([k, v]) => [ym(k), money(v)])),
    account: money(raw.account ?? 0), etf: money(raw.etf ?? 0), stocks: money(raw.stocks ?? 0),
    wishes: raw.wishes.map(w => ({ id: id(w.id), name: text(w.name), amount: money(w.amount), wait: w.wait === 14 ? 14 : 30, added: date(w.added), dropped: w.dropped ? date(w.dropped) : null })),
    closed: ym(raw.closed), lastBackup: raw.lastBackup ? date(raw.lastBackup) : null, remind: raw.remind !== false,
    analysis: raw.analysis ? { at: date(raw.analysis.at), text: String(raw.analysis.text).slice(0, 5000) } : null
  };
}

/** Solange der Showcase-Speicher existiert, arbeitet die App nur damit und fasst die echten Daten nicht an. */
export const demo = typeof localStorage !== 'undefined' && localStorage.getItem(SHOW) !== null;
const key = demo ? SHOW : KEY, placeKey = demo ? SHOW_PLACE : PLACE;

export function startShowcase(data) {
  localStorage.removeItem(SHOW_PLACE);
  localStorage.setItem(SHOW, JSON.stringify(data));
}
export function endShowcase() {
  localStorage.removeItem(SHOW);
  localStorage.removeItem(SHOW_PLACE);
}

export function load() {
  localStorage.removeItem('finanztracker.pin'); // gab es bis Fassung 2 der App
  const raw = localStorage.getItem(key);
  return raw ? normalize(JSON.parse(raw)) : fresh();
}
export const save = data => localStorage.setItem(key, JSON.stringify(data));
export const isDataKey = k => k === key;
/** Ein anderes Fenster hat den Showcase gestartet oder beendet. */
export const switched = k => k === SHOW && (localStorage.getItem(SHOW) !== null) !== demo;

export const setPlace = place => localStorage.setItem(placeKey, JSON.stringify(place));
export const getPlace = () => { try { return JSON.parse(localStorage.getItem(placeKey)); } catch { return null; } };
// Der echte Key bleibt im Showcase außen vor.
export const getApiKey = () => demo ? 'showcase' : localStorage.getItem(API) || '';
export const setApiKey = value => { if (!demo) value ? localStorage.setItem(API, value) : localStorage.removeItem(API); };
