import { addMonths, addYm, cents, dayDiff, daysIn, local, sum, thisMonth, today, ymOf } from './util.js';

/** Archiv-Arten: Kürzel, Mehrzahl, Einzahl, Farbe, Höhe im Regal */
export const ARTS = [
  ['spiel', 'Videospiele', 'Videospiel', '#5A4FC4', 78], ['buch', 'Bücher', 'Buch', '#B8522A', 86],
  ['manga', 'Manga', 'Manga', '#7D3416', 66], ['film', 'Filme', 'Film', '#C08410', 72]
];
export const CAT_ARTS = { free: ['film'], tech: ['spiel'], book: ['buch', 'manga'] };
export const INCOME = [['sale', 'Verkauf'], ['refund', 'Rückzahlung Strom / Gas'], ['gift', 'Geldgeschenk'], ['other', 'Sonstige Einnahme']];
export const RATES = ['Oft verwendet', 'Nicht benutzt bisher, aber würde ich wieder kaufen', 'Fehlkauf'];

// Änderungen gelten ab einem Monat, ältere Monate behalten ihren Stand.
export const verAt = (vers, ym) => vers.findLast(v => v.from <= ym) ?? null;
export function change(vers, ym, patch) {
  const last = vers.at(-1);
  if (last.from >= ym) Object.assign(last, patch);
  else vers.push({ ...last, ...patch, from: ym });
}
export const itemAt = (item, ym) => item.end && ym >= item.end ? null : verAt(item.vers, ym);
export const isDue = (v, ym) => (+ym.slice(5) - 1 - v.start + 12) % v.every === 0;
export const monthly = (v, ym) => !v || v.paused ? 0 : v.every === 1 ? v.amount : v.spread ? Math.round(v.amount / v.every) : isDue(v, ym) ? v.amount : 0;
export const nextDue = (v, ym) => [...Array(12)].map((_, i) => addYm(ym, i)).find(m => isDue(v, m));
export const groupSum = (g, ym) => sum(g.items, i => monthly(itemAt(i, ym), ym));
export const limitAt = (cat, ym) => verAt(cat.limits, ym)?.amount ?? 0;

/** Der Monat, der gerade zählt: vor dem Start ist das schon der Startmonat. */
export const base = d => thisMonth() > d.start ? thisMonth() : d.start;
/** Buchungen ab dem Startmonat. Alles davor zählt nirgends mit. */
export const real = d => d.tx.filter(t => ymOf(t.date) >= d.start);
export const open = d => real(d).filter(t => t.type === 'buy' && !t.cat);

export function month(d, ym) {
  const tx = d.tx.filter(t => ymOf(t.date) === ym), of = type => tx.filter(t => t.type === type);
  const tracked = ym >= d.start, buys = of('buy'), ins = of('in');
  const salary = tracked ? verAt(d.salary, ym)?.amount ?? 0 : 0, extra = sum(ins, t => t.amount), income = salary + extra;
  const fix = tracked ? sum(d.groups, g => groupSum(g, ym)) : 0, invest = tracked ? d.invest[ym] ?? 0 : 0, spent = sum(buys, t => t.amount);
  const budget = income - fix - invest;
  return { ym, tracked, tx, buys, ins, salary, extra, income, fix, invest, spent, budget, free: budget - spent, saved: budget - spent + invest, waste: sum(of('waste'), t => t.amount), days: daysIn(ym) };
}
export const catSpent = (m, id) => sum(m.buys.filter(t => t.cat === id), t => t.amount);
export const daysLeft = (ym, now = today()) => ym === ymOf(now) ? daysIn(ym) - +now.slice(8) + 1 : ym > ymOf(now) ? daysIn(ym) : 0;
export const spentUntil = (m, day) => sum(m.buys.filter(t => +t.date.slice(8) <= day), t => t.amount);

/** Monat, für den „In Aktien investiert“ gerade eingetragen wird. */
export const investMonth = (d, ym) => ym >= d.start ? ym : base(d);
export const firstMonth = d => d.tx.reduce((a, t) => ymOf(t.date) < a ? ymOf(t.date) : a, d.start);
export const firstYear = d => +d.start.slice(0, 4);
export const lastYear = d => +base(d).slice(0, 4);
/** Alle zwölf Monate eines Jahres. Monate vor dem Start und in der Zukunft sind null. */
export const year = (d, y) => [...Array(12)].map((_, i) => addYm(`${y}-01`, i)).map(ym => ym >= d.start && ym <= thisMonth() ? month(d, ym) : null);

export const dueOn = t => addMonths(t.date, 6);
export const toRate = (d, now = today()) => real(d).filter(t => t.type === 'buy' && t.later && t.rate === null && dueOn(t) <= now);
export const nextRate = d => real(d).filter(t => t.type === 'buy' && t.later && t.rate === null).map(dueOn).sort()[0];
export const waited = (w, now = today()) => dayDiff(w.added, now);
export const wishReady = w => waited(w) >= w.wait;
export const backupAge = d => dayDiff(d.lastBackup ?? d.since, today());
export const backupDue = d => d.remind && backupAge(d) >= 30;

/** Liest „50 Netto Lebensmittel“ in Betrag und Text. */
export function parseEntry(text) {
  const N = '(?:\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)(?![\\d.,]*\\d)', E = '(?:€|euro|eur)(?!\\p{L})';
  const tries = [`(${N})\\s*${E}`, `${E}\\s*(${N})`, `^\\s*(${N})(?=\\s|$)`, `(?<=\\s)(${N})\\s*$`, `(?<![\\p{L}\\d.,])(${N})(?!\\p{L})`];
  for (const t of tries) {
    const m = text.match(new RegExp(t, 'iu'));
    if (m) return { amount: cents(m[1]), rest: (text.slice(0, m.index) + ' ' + text.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim() };
  }
  return { amount: 0, rest: text.replace(/\s+/g, ' ').trim() };
}

const word = w => new RegExp(`(?<!\\p{L})(?:${w})(?!\\p{L})`, 'iu');
const CAT_WORDS = { food: 'lebensmittel|drogerie', free: 'freizeit|film|filme', rest: 'restaurant|kultur', tech: 'technik|gaming|videospiel|videospiele', book: 'bücher|buch|manga', wear: 'kleidung|shopping', home: 'haushalt|einrichtung' };
const ART_WORDS = { spiel: 'videospiel|videospiele', film: 'film|filme', buch: 'buch|bücher', manga: 'manga' };
const IN_WORDS = { sale: 'kleinanzeigen|verkauf|verkauft|ebay|vinted', refund: 'strom|gas|rückzahlung|erstattung', gift: 'geschenk|geldgeschenk|geburtstag' };
const find = (map, text) => Object.keys(map).find(k => word(map[k]).test(text)) ?? null;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** Vorschlag aus Stichwörtern, eigenen Kategorienamen oder einem früheren gleichen Kauf. */
export function guess(d, mode, rest) {
  if (mode === 'in') return { kind: find(IN_WORDS, rest) ?? 'other', title: cap(rest) };
  const live = d.cats.filter(c => !c.gone), known = id => live.some(c => c.id === id) ? id : null;
  const key = find(CAT_WORDS, rest);
  let cat = known(key), title = rest, art = null;
  if (cat) {
    art = (CAT_ARTS[cat] ?? []).find(a => word(ART_WORDS[a]).test(rest)) ?? null;
    const w = CAT_WORDS[key], short = rest.replace(new RegExp(`^(?:${w})\\s+|\\s+(?:${w})$`, 'giu'), '').trim();
    title = short || rest;
  } else {
    cat = live.find(c => c.name && rest.toLowerCase().includes(c.name.toLowerCase()))?.id ?? null;
    const same = !cat && rest && d.tx.findLast(t => t.type === 'buy' && t.cat && t.title.toLowerCase() === rest.toLowerCase());
    if (same && known(same.cat)) { cat = same.cat; art = same.art; }
  }
  return { cat, art, title: cap(title) };
}
export const rateLater = cat => ['tech', 'book', 'wear', 'home'].includes(cat);

export const yearlyFix = d => d.groups.flatMap(g => g.items).map(i => itemAt(i, base(d))).filter(v => v && !v.paused && v.amount)
  .map(v => ({ name: v.name, amount: Math.round(v.amount * 12 / v.every) })).sort((a, b) => b.amount - a.amount);

/** Kennzahlen eines Jahres rund um Käufe, für Analyse und Haiku. */
export function habits(d, y) {
  const buys = real(d).filter(t => t.type === 'buy'), inYear = buys.filter(t => +t.date.slice(0, 4) === y), rated = buys.filter(t => t.rate !== null);
  const week = [1, 2, 3, 4, 5, 6, 0].map(w => ({ day: w, amount: sum(inYear.filter(t => local(t.date).getDay() === w), t => t.amount) }));
  const rates = d.cats.map(c => ({ cat: c, n: [0, 1, 2].map(r => rated.filter(t => t.cat === c.id && t.rate === r).length) })).filter(r => sum(r.n));
  return { inYear, rated, week, rates, count: [0, 1, 2].map(r => rated.filter(t => t.rate === r).length), top: [...inYear].sort((a, b) => b.amount - a.amount).slice(0, 10), use: rated.filter(t => t.uses).sort((a, b) => a.amount / a.uses - b.amount / b.uses) };
}
export const thirds = m => [[1, 10], [11, 20], [21, 31]].map(([a, b]) => ({ a, b, amount: spentUntil(m, b) - spentUntil(m, a - 1) }));
export function food(d, y) {
  const tx = real(d).filter(t => +t.date.slice(0, 4) === y), waste = tx.filter(t => t.type === 'waste');
  return { waste, months: [...Array(12)].map((_, i) => sum(waste.filter(t => +t.date.slice(5, 7) === i + 1), t => t.amount)), total: sum(waste, t => t.amount), bought: sum(tx.filter(t => t.type === 'buy' && t.cat === 'food'), t => t.amount) };
}
