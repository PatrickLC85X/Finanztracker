// HTML-Vorlagen: alles, was eingesetzt wird, ist automatisch maskiert.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const put = v => v == null || v === true || v === false ? ''
  : Array.isArray(v) ? v.map(put).join('')
  : v instanceof Raw ? v.s
  : String(v).replace(/[&<>"']/g, c => ESC[c]);
export const h = (parts, ...vals) => new Raw(parts.reduce((out, p, i) => out + p + (i < vals.length ? put(vals[i]) : ''), ''));

export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

// Beträge sind überall ganze Cent.
export const eur = (cents, digits = 2) => plain(cents, digits) + ' €';
export const plain = (cents, digits = 2) => (cents / 100).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace('-', '−');
export const pct = (part, whole, digits = 0) => (whole > 0 ? part / whole * 100 : 0).toLocaleString('de-DE', { maximumFractionDigits: digits }).replace('-', '−') + ' %';

/** „1.284,60“, „1284.6“ oder „1.200“ in Cent. */
export function cents(text) {
  let s = String(text).replace(/[^\d.,]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.min(Math.round(n * 100), 99999999999) : 0;
}

const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const ymOf = date => date.slice(0, 7);
export const thisMonth = () => ymOf(today());
export const local = date => { const [y, m, d] = date.split('-').map(Number); return new Date(y, m - 1, d); };
export const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
export const addYm = (ym, n) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
export const addMonths = (date, n) => { const ym = addYm(ymOf(date), n); return `${ym}-${pad(Math.min(+date.slice(8), daysIn(ym)))}`; };
export const dayDiff = (a, b) => Math.round((local(b) - local(a)) / 864e5);
export const monthName = ym => MONTHS[+ym.slice(5) - 1];
export const monthLong = ym => `${monthName(ym)} ${ym.slice(0, 4)}`;
export const dayLong = date => `${+date.slice(8)}. ${monthName(date.slice(0, 7))}`;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const sum = (list, f = x => x) => list.reduce((a, x) => a + f(x), 0);
