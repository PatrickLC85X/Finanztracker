import { thisMonth, today, addMonths, addYm, uid } from './util.js';

const KEY = 'finanztracker.data', PIN = 'finanztracker.pin', API = 'finanztracker.apikey';

export const COLORS = [['Grün', '#2E7D4F'], ['Ocker', '#C08410'], ['Petrol', '#1286A6'], ['Indigo', '#5A4FC4'], ['Kupfer', '#B8522A'], ['Mauve', '#A64C9C'], ['Oliv', '#7C8F1E'], ['Stahlblau', '#3E6FB0']];

export const newItem = (name, ym = thisMonth()) => ({ id: uid(), end: null, vers: [{ from: ym, name, amount: 0, every: 1, start: 0, spread: true, paused: false }] });

export function fresh() {
  const ym = thisMonth();
  const group = (name, items) => ({ id: uid(), name, end: null, items: items.map(n => newItem(n, ym)) });
  const cat = (id, name, i) => ({ id, name, color: COLORS[i][1], gone: false, limits: [{ from: ym, amount: 0 }] });
  const demo = (title, amount, cat, months) => ({ id: uid(), type: 'buy', date: addMonths(today(), -months), title, amount, cat, art: null, kind: null, later: true, rate: null, uses: 0, demo: true });
  return {
    v: 1, start: ym, since: today(),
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
    tx: [demo('Kopfhörer', 14900, 'tech', 7), demo('Bürostuhl', 22900, 'home', 6)],
    invest: {}, account: 0, wishes: [],
    closed: addYm(ym, -1), lastBackup: null, remind: true, analysis: null
  };
}

const YM = /^\d{4}-(0[1-9]|1[0-2])$/, DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Prüft und säubert Daten aus Speicher oder Sicherung. Wirft, wenn es keine Finanztracker-Daten sind. */
export function normalize(raw) {
  const fail = why => { throw new Error('Ungültige Daten: ' + why); };
  if (!raw || typeof raw !== 'object' || raw.v !== 1) fail('Format');
  for (const k of ['salary', 'groups', 'cats', 'tx', 'wishes']) if (!Array.isArray(raw[k])) fail(k);
  const money = n => Number.isFinite(n) && n >= 0 ? Math.round(n) : fail('Betrag');
  const ym = s => YM.test(s) ? s : fail('Monat');
  const date = s => DATE.test(s) ? s : fail('Datum');
  const text = s => typeof s === 'string' ? s.slice(0, 300) : fail('Text');
  const id = s => typeof s === 'string' && s ? s : fail('Kennung');
  const vers = (list, f) => Array.isArray(list) && list.length ? list.map(v => ({ from: ym(v.from), ...f(v) })).sort((a, b) => a.from < b.from ? -1 : 1) : fail('Verlauf');
  const amount = v => ({ amount: money(v.amount) });
  const end = s => s ? ym(s) : null, opt = s => typeof s === 'string' ? s : null;
  return {
    v: 1, start: ym(raw.start), since: date(raw.since),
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
      rate: [0, 1, 2].includes(t.rate) ? t.rate : null, uses: Number.isInteger(t.uses) && t.uses > 0 ? t.uses : 0, ...(t.demo ? { demo: true } : {})
    })),
    invest: Object.fromEntries(Object.entries(raw.invest || {}).map(([k, v]) => [ym(k), money(v)])),
    account: money(raw.account ?? 0),
    wishes: raw.wishes.map(w => ({ id: id(w.id), name: text(w.name), amount: money(w.amount), wait: w.wait === 14 ? 14 : 30, added: date(w.added), dropped: w.dropped ? date(w.dropped) : null })),
    closed: ym(raw.closed), lastBackup: raw.lastBackup ? date(raw.lastBackup) : null, remind: raw.remind !== false,
    analysis: raw.analysis ? { at: date(raw.analysis.at), text: String(raw.analysis.text).slice(0, 5000) } : null
  };
}

export function load() {
  const raw = localStorage.getItem(KEY);
  return raw ? normalize(JSON.parse(raw)) : fresh();
}
export const save = data => localStorage.setItem(KEY, JSON.stringify(data));
export const isDataKey = key => key === KEY;

export const getPin = () => localStorage.getItem(PIN) || '1234';
export const setPin = pin => localStorage.setItem(PIN, pin);
export const getApiKey = () => localStorage.getItem(API) || '';
export const setApiKey = key => key ? localStorage.setItem(API, key) : localStorage.removeItem(API);
