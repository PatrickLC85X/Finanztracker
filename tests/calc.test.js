import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { backupDue, base, change, dueOn, guess, habits, itemAt, month, monthly, nextDue, open, parseEntry, real, toRate, year, yearlyFix, daysLeft } from '../js/calc.js';
import { fresh, newItem, normalize } from '../js/store.js';
import { bestYear, review, showcase, sort } from '../js/showcase.js';
import { addMonths, cents, eur, today } from '../js/util.js';

mock.timers.enable({ apis: ['Date'], now: new Date(2027, 11, 26, 12) });
const buy = (date, amount, cat = null, more = {}) => ({ id: date + amount, type: 'buy', date, title: 'X', amount, cat, art: null, kind: null, later: false, rate: null, uses: 0, ...more });

test('Beträge lesen', () => {
  for (const [s, c] of [['1.284,60', 128460], ['12.5', 1250], ['1.200', 120000], ['', 0], ['50', 5000], ['0,07', 7]]) assert.equal(cents(s), c, s);
  assert.equal(eur(-128460), '−1.284,60 €');
});

test('Eingabezeile zerlegen', () => {
  for (const [s, amount, rest] of [
    ['50 Netto Lebensmittel', 5000, 'Netto Lebensmittel'], ['70 Euro Pokemon Wind Switch 2', 7000, 'Pokemon Wind Switch 2'],
    ['Pokemon Switch 2 70€', 7000, 'Pokemon Switch 2'], ['Switch 2 Spiel 59,99', 5999, 'Switch 2 Spiel'], ['1.200,50 Sofa', 120050, 'Sofa'],
    ['4,00 € 5 Euro Burger', 400, '5 Euro Burger'], ['Rewe', 0, 'Rewe'], ['Rewe 23.15', 2315, 'Rewe']
  ]) assert.deepEqual(parseEntry(s), { amount, rest }, s);
});

test('Kategorie vorschlagen', () => {
  const d = fresh();
  assert.deepEqual(guess(d, 'buy', 'Netto Lebensmittel'), { cat: 'food', art: null, title: 'Netto' });
  assert.deepEqual(guess(d, 'buy', 'Videospiel Hades'), { cat: 'tech', art: 'spiel', title: 'Hades' });
  assert.deepEqual(guess(d, 'buy', 'Frieren Manga'), { cat: 'book', art: 'manga', title: 'Frieren' });
  assert.equal(guess(d, 'buy', 'Netto').cat, null);
  d.tx.push({ ...buy('2026-12-01', 100, 'food'), title: 'Netto' });
  assert.equal(guess(d, 'buy', 'netto').cat, 'food');
  assert.equal(guess(d, 'in', 'Rückzahlung Gas').kind, 'refund');
});

test('Intervalle: verteilt oder voll im Fälligkeitsmonat', () => {
  const v = { amount: 24000, every: 12, start: 2, spread: true, paused: false };
  assert.equal(monthly(v, '2026-12'), 2000);
  assert.equal(monthly({ ...v, spread: false }, '2026-12'), 0);
  assert.equal(monthly({ ...v, spread: false }, '2027-03'), 24000);
  assert.equal(nextDue({ ...v, spread: false }, '2026-12'), '2027-03');
  assert.equal(monthly({ ...v, every: 3, start: 1, spread: false }, '2026-11'), 24000);
  assert.equal(monthly({ ...v, paused: true }, '2026-12'), 0);
});

test('Änderungen und Löschen wirken nicht rückwirkend', () => {
  const it = newItem({ name: 'Miete' }, '2026-10');
  change(it.vers, '2026-10', { amount: 80000 });
  change(it.vers, '2026-12', { amount: 85000 });
  assert.equal(monthly(itemAt(it, '2026-11'), '2026-11'), 80000);
  assert.equal(monthly(itemAt(it, '2026-12'), '2026-12'), 85000);
  it.end = '2026-12';
  assert.equal(itemAt(it, '2026-12'), null);
  assert.equal(itemAt(it, '2026-11').amount, 80000);
  assert.equal(itemAt(it, '2026-09'), null);
});

test('Monat: Investiertes und Rest zählen als gespart, Extra zum Budget, Müll nicht', () => {
  const d = { ...fresh(), start: '2027-12' };
  d.salary[0].amount = 285000;
  change(d.groups[0].items[0].vers, '2027-12', { amount: 85000 });
  d.invest['2027-12'] = 35000;
  d.tx.push(buy('2027-12-02', 5000, 'food'), { ...buy('2027-12-03', 4500), type: 'in' }, { ...buy('2027-12-04', 600), type: 'waste' });
  const m = month(d, '2027-12');
  assert.deepEqual([m.income, m.fix, m.spent, m.free, m.saved, m.waste], [289500, 85000, 5000, 164500, 199500, 600]);
  assert.equal(month(d, '2026-11').tracked, false);
  assert.equal(year(d, 2027).filter(Boolean).length, 1);
  assert.equal(daysLeft('2027-12'), 6);
  assert.equal(yearlyFix(d)[0].amount, 1020000);
});

test('Bewertung nach sechs Monaten', () => {
  const d = { ...fresh(), start: '2027-01' };
  d.tx.push(buy('2027-06-26', 100, 'tech', { later: true }), buy('2027-06-27', 100, 'tech', { later: true }));
  assert.equal(toRate(d).length, 1);
  assert.equal(dueOn({ date: '2027-08-31' }), '2028-02-29');
  assert.equal(addMonths('2027-12-26', -6), '2027-06-26');
});

test('Vor dem Start zählt nichts, der Startmonat ist schon planbar', () => {
  mock.timers.setTime(new Date(2026, 11, 26, 12).getTime());
  const d = fresh();
  assert.equal(d.start, '2027-01');
  assert.equal(base(d), '2027-01');
  assert.equal(d.tx.length, 0);
  d.salary[0].amount = 285000;
  d.invest['2026-12'] = 500;
  d.tx.push(buy('2026-12-20', 5000, 'tech', { later: true, art: 'spiel', rate: 2 }), buy('2026-12-21', 700));
  assert.deepEqual([month(d, '2026-12').income, month(d, '2026-12').invest, month(d, '2026-12').tracked], [0, 0, false]);
  assert.equal(month(d, '2027-01').free, 285000);
  assert.equal(daysLeft('2027-01'), 31);
  assert.deepEqual([open(d).length, real(d).length, habits(d, 2026).rated.length, year(d, 2026).filter(Boolean).length, year(d, 2027).filter(Boolean).length], [0, 0, 0, 0, 0]);
  mock.timers.setTime(new Date(2027, 11, 26, 12).getTime());
});

test('Fassung 1 übernehmen: Eingaben bleiben, Beispiele und Dezember-Stand gehen', () => {
  const old = JSON.parse(JSON.stringify(fresh())), v = (from, amount) => ({ from, amount });
  Object.assign(old, { v: 1, start: '2026-12', closed: '2026-11', salary: [v('2026-12', 285000)] });
  delete old.etf; delete old.stocks;
  old.groups[0].items[0].vers = [{ from: '2026-12', name: 'Miete', amount: 85000, every: 1, start: 0, spread: true, paused: false }];
  old.cats[0].limits = [v('2026-12', 38000), v('2027-03', 40000)];
  old.tx = [{ ...buy('2026-05-26', 14900, 'tech'), demo: true }, buy('2026-12-26', 1200, 'food')];
  const d = normalize(old);
  assert.deepEqual([d.v, d.start, d.closed, d.etf, d.stocks, d.tx.length], [2, '2027-01', '2026-12', 0, 0, 1]);
  assert.deepEqual(d.salary, [v('2027-01', 285000)]);
  assert.deepEqual(d.cats[0].limits, [v('2027-01', 38000), v('2027-03', 40000)]);
  assert.equal(month(d, '2027-01').fix, 85000);
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(d))), d);
});

test('Sicherung: hin und zurück gleich, Unfug wird abgelehnt', () => {
  const d = fresh();
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(d))), d);
  assert.throws(() => normalize({}));
  assert.throws(() => normalize({ ...d, tx: [{ id: 'a', type: 'buy', date: '2026-13-01', title: '', amount: 1 }] }));
  assert.throws(() => normalize({ ...d, tx: [{ ...buy('2026-12-01', -5) }] }));
  assert.equal(normalize({ ...d, cats: d.cats.map(c => ({ ...c, color: 'red;x' })) }).cats[0].color, '#3E6FB0');
});

test('Erinnerung an die Sicherung nach 30 Tagen', () => {
  const d = fresh();
  assert.equal(backupDue(d), false);
  assert.equal(backupDue({ ...d, since: '2027-11-26' }), true);
  assert.equal(backupDue({ ...d, lastBackup: '2027-12-20', since: '2026-01-01' }), false);
});

test('Showcase: zu jedem Datum stimmig und gefüllt', () => {
  const back = Date.now();
  for (const day of ['2027-01-01', '2027-01-31', '2027-04-02', '2028-02-29', '2027-12-27', '2026-12-27']) {
    mock.timers.setTime(new Date(`${day}T12:00`).getTime());
    const d = showcase();
    assert.deepEqual(normalize(JSON.parse(JSON.stringify(d))), d, day);
    assert.ok(d.tx.every(t => t.date <= today()), day);
    const all = [...year(d, +day.slice(0, 4) - 1), ...year(d, +day.slice(0, 4))].filter(Boolean);
    assert.ok(all.length >= 13 && all.every(m => m.fix > 0 && m.income > 0 && m.free > 0), day);
    assert.ok(all.slice(0, -1).every(m => m.saved / m.income > .05 && m.saved / m.income < .5), day);
    const hab = habits(d, bestYear());
    assert.ok(hab.count.every(n => n > 0) && hab.use.length > 3 && toRate(d).length === 2 && open(d).length === 3, day);
    assert.equal(sort(d, open(d)).length, 3);
    const once = d.tx.filter(t => t.later || t.art).map(t => t.title);
    assert.equal(new Set(once).size, once.length, day);
    assert.doesNotMatch(review(d), /NaN|undefined|Infinity/);
  }
  mock.timers.setTime(back);
});
