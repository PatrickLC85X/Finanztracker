// Erfundenes Haushaltsbuch zum Vorzeigen. Alles hier ist ausgedacht.
import { base, catSpent, food, guess, habits, month, year } from './calc.js';
import { COLORS } from './store.js';
import { addMonths, addYm, daysIn, eur, iso, local, monthName, sum, thisMonth, today } from './util.js';

/** Fester Zufall: Der Showcase sieht jedes Mal gleich stimmig aus. */
function dice(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const ago = (date, n) => { const d = local(date); d.setDate(d.getDate() - n); return iso(d); };

const FIX = [
  ['Wohnung', [['Miete', 86000], ['Strom', 6200], ['Heizung', 7400]]],
  ['Versicherung', [['Haftpflicht', 6480, 12, 2], ['Hausrat', 8940, 12, 8]]],
  ['Internet & Telefon', [['Internet', 3995], ['Handy', 1499]]],
  ['Abos', [['Videostreaming', 1399], ['Musik', 1099], ['Fitnessstudio', 2990]]],
  ['Mobilität', [['Fahrkarte', 6300]]],
  ['Sonstiges', [['Rundfunkbeitrag', 5508, 3, 1]]]
];
const LIMITS = { food: ['Lebensmittel & Drogerie', 42000], free: ['Freizeit', 9000], rest: ['Restaurant & Kultur', 13000], tech: ['Technik & Gaming', 9000], book: ['Bücher & Manga', 4500], wear: ['Kleidung & Shopping', 9000], home: ['Haushalt & Einrichtung', 8000] };

// Titel, Preis, Bewertung (0 oft verwendet, 1 würde ich wieder kaufen, 2 Fehlkauf), Nutzungen, Archiv-Art
const POOL = {
  tech: [['Stardew Valley', 1399, 0, 85, 'spiel'], ['Kabellose Kopfhörer', 12900, 0, 210], ['Hades', 2499, 0, 60, 'spiel'], ['Kart-Rennspiel', 4999, 0, 45, 'spiel'], ['VR-Brille', 24900, 2, 0], ['Hollow Knight', 1499, 1, 0, 'spiel'], ['Smarte Lampe', 3499, 2, 0], ['Celeste', 1999, 0, 30, 'spiel'], ['Mechanische Tastatur', 8900, 0, 180], ['Weltraum-Strategie', 3999, 2, 0, 'spiel'], ['Powerbank', 2999, 0, 40], ['Portal 2', 999, 0, 20, 'spiel'], ['Webcam', 4999, 1, 0], ['Outer Wilds', 2299, 0, 25, 'spiel']],
  book: [['Der Marsianer', 1299, 0, 2, 'buch'], ['Yotsuba Band 1', 800, 1, 0, 'manga'], ['Yotsuba Band 2', 800, 1, 0, 'manga'], ['Momo', 1400, 0, 3, 'buch'], ['Kochbuch Feierabend', 2800, 0, 25, 'buch'], ['Die Verwandlung', 600, 1, 0, 'buch'], ['Yotsuba Band 3', 800, 1, 0, 'manga'], ['Aktien für Einsteiger', 2499, 2, 0, 'buch'], ['Akira Band 1', 2000, 0, 3, 'manga'], ['Akira Band 2', 2000, 1, 0, 'manga'], ['Per Anhalter durch die Galaxis', 1200, 0, 4, 'buch'], ['Yotsuba Band 4', 800, 1, 0, 'manga'], ['Sofies Welt', 1500, 1, 0, 'buch'], ['Akira Band 3', 2000, 0, 2, 'manga'], ['Dune', 1699, 0, 2, 'buch'], ['Yotsuba Band 5', 800, 1, 0, 'manga'], ['Die unendliche Geschichte', 1600, 0, 2, 'buch'], ['Akira Band 4', 2000, 1, 0, 'manga'], ['Schach verstehen', 1999, 2, 0, 'buch'], ['Yotsuba Band 6', 800, 1, 0, 'manga'], ['Der Schwarm', 1500, 1, 0, 'buch'], ['Akira Band 5', 2000, 0, 2, 'manga'], ['Der Hobbit', 1300, 0, 3, 'buch'], ['Yotsuba Band 7', 800, 1, 0, 'manga']],
  wear: [['Winterjacke', 13900, 0, 90], ['Weiße Sneaker', 8900, 0, 120], ['Leinenhemd', 4999, 1, 0], ['Enge Jeans', 6999, 2, 0], ['Laufschuhe', 11900, 0, 70], ['Wollpullover', 5999, 0, 40], ['Sonnenbrille', 2999, 1, 0], ['Regenschirm', 1999, 0, 15], ['Wanderschuhe', 12900, 0, 35], ['Mütze', 1999, 0, 50], ['Sakko', 9900, 2, 0], ['Rucksack', 7900, 0, 160], ['Badehose', 2499, 1, 0], ['Schal', 2999, 0, 45], ['T-Shirts', 3999, 0, 80], ['Gürtel', 2499, 1, 0]],
  home: [['Schreibtischlampe', 4500, 0, 200], ['Gusspfanne', 5900, 0, 110], ['Eismaschine', 7900, 2, 0], ['Bettwäsche', 4900, 0, 60], ['Zimmerpflanze', 1800, 1, 0], ['Espressokocher', 3200, 0, 240], ['Bücherregal', 8900, 0, 300], ['Raclettegrill', 4900, 1, 0], ['Messerset', 6900, 0, 220], ['Saftpresse', 5900, 2, 0], ['Wäschekorb', 2900, 0, 90], ['Teppich', 7900, 1, 0], ['Wanduhr', 2499, 1, 0], ['Handtücher', 3900, 0, 150], ['Waffeleisen', 3500, 0, 12], ['Bilderrahmen', 1900, 1, 0]],
  film: ['Chihiros Reise', 'Zurück in die Zukunft', 'Der dritte Mann', 'Mein Nachbar Totoro', 'Metropolis', 'Das Boot', 'Casablanca', 'Lola rennt', 'Das Fenster zum Hof', 'Prinzessin Mononoke', 'Moderne Zeiten', 'Paddington'].map((t, i) => [t, 699 + i % 4 * 100, null, 0, 'film']),
  free: [['Kletterhalle', 1450], ['Schwimmbad', 750], ['Minigolf', 1100], ['Freizeitpark', 4900], ['Bouldern', 1290], ['Bowling', 1850]]
};
const SHOPS = ['Supermarkt', 'Wochenmarkt', 'Drogerie', 'Bäckerei', 'Bioladen'], OUT = [['Pizzeria', 2450], ['Kino', 1650], ['Sushi', 3280], ['Café', 1140], ['Burgerladen', 1890], ['Konzert', 4500], ['Museum', 900], ['Thailändisch', 2160]];

/** Volles Vorjahr plus das laufende Jahr, damit Verlauf, Archiv und Analyse immer etwas zeigen. */
export function showcase() {
  const now = today(), ym = thisMonth(), y = +ym.slice(0, 4), start = `${y - 1}-01`, roll = dice(27), tx = [], next = {};
  const between = (a, b) => a + roll() * (b - a), price = (a, b) => Math.round(between(a, b) / 10) * 10 - 1;
  const add = (date, title, amount, more) => { if (date <= now) tx.push({ id: `s${tx.length}`, type: 'buy', date, title, amount, cat: null, art: null, kind: null, later: false, rate: null, uses: 0, ...more }); };
  const pick = (cat, date) => {
    const [title, amount, rate, uses = 0, art = null] = POOL[cat][(next[cat] = (next[cat] ?? -1) + 1) % POOL[cat].length], later = cat !== 'free' && cat !== 'film';
    add(date, title, amount, { cat: cat === 'film' ? 'free' : cat, art, later, ...(later && addMonths(date, 6) <= now ? { rate, uses } : {}) });
  };
  for (let m = start, i = 0; m <= ym; m = addYm(m, 1), i++) {
    const at = n => `${m}-${String(Math.min(n, daysIn(m))).padStart(2, '0')}`, some = (a, b) => at(Math.round(between(a, b)));
    for (let d = 1; d <= daysIn(m); d++) {
      const day = local(at(d)).getDay();
      if (day === 6) add(at(d), SHOPS[roll() < .8 ? 0 : 1], price(4800, 7600), { cat: 'food' });
      if (day === 3) add(at(d), SHOPS[Math.floor(between(1, 5))], price(900, 2600), { cat: 'food' });
      if (day === 5 && roll() < .75) { const [t, a] = OUT[Math.floor(roll() * OUT.length)]; add(at(d), t, a, { cat: 'rest' }); }
    }
    pick('book', some(2, 9));
    pick('free', some(3, 12)); if (i % 2) pick('film', some(15, 27));
    if (i % 2 === 0 || i % 12 === 11) pick('tech', some(5, 20));
    if (i % 3 !== 2) pick('wear', some(6, 23));
    if (i % 3 !== 0) pick('home', some(4, 25));
    if (i % 12 === 7) add(at(8), 'Ferienwohnung am See', 48000, { cat: 'free' });
    if (i % 12 === 11) add(at(12), 'Weihnachtsgeschenke', 18500, { cat: 'wear' });
    for (const n of [between(4, 12), ...(roll() < .55 ? [between(16, 26)] : [])]) add(at(Math.round(n)), 'Lebensmittel im Müll', price(180, 780), { type: 'waste' });
    if (i % 3 === 1) add(at(17), ['Fahrrad verkauft', 'Alter Monitor', 'Spielesammlung'][Math.floor(i / 3) % 3], [9500, 4500, 6000][Math.floor(i / 3) % 3], { type: 'in', kind: 'sale' });
    if (i % 12 === 4) add(at(11), 'Geburtstagsgeld', 10000, { type: 'in', kind: 'gift' });
    if (i % 12 === 2) add(at(20), 'Strom', 8640, { type: 'in', kind: 'refund' });
  }
  // Zwei Käufe warten noch auf ihre Bewertung, drei auf eine Kategorie.
  tx.filter(t => t.rate !== null).slice(-2).forEach(t => Object.assign(t, { rate: null, uses: 0 }));
  for (const [title, amount] of [['Drogerie', 1645], ['Brettspielabend', 1200], ['Taschenbuch Krimi', 1300]]) add(now, title, amount);

  const from = (list, more = {}) => list.map(([m, amount]) => ({ from: m, amount, ...more }));
  let n = 0;
  return {
    v: 2, start, since: `${start}-01`,
    salary: from([[start, 278000], [`${y - 1}-10`, 292000]]),
    groups: FIX.map(([name, items], g) => ({ id: `g${g}`, name, end: null, items: items.map(([title, amount, every = 1, first = 0]) => ({ id: `i${n++}`, end: null, vers: from([[start, amount]], { name: title, every, start: first, spread: true, paused: false }) })) })),
    cats: Object.entries(LIMITS).map(([id, [name, amount]], i) => ({ id, name, color: COLORS[i][1], gone: false, limits: from([[start, amount]]) })),
    tx: tx.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0),
    invest: Object.fromEntries([...Array(24)].map((_, i) => addYm(start, i)).filter(m => m <= ym).map((m, i) => [m, [20000, 25000, 25000, 30000][Math.floor(i / 5) % 4]])),
    account: 684000, etf: 1248050, stocks: 317520,
    wishes: [['Tablet', 32900, 30, 34], ['Regenjacke', 8900, 14, 6], ['Neues Fahrradschloss', 4500, 30, 11], ['Drohne', 39900, 30, 45, true], ['Zweite Konsole', 27900, 30, 60, true]].map(([name, amount, wait, days, dropped], i) => ({ id: `w${i}`, name, amount, wait, added: ago(now, days), dropped: dropped ? now : null })),
    closed: addYm(ym, -1), lastBackup: ago(now, 6), remind: true, analysis: { at: now, text: '' }
  };
}

/** Bis März ist das Vorjahr aussagekräftiger. */
export const bestYear = () => +today().slice(0, 4) - (+today().slice(5, 7) < 4 ? 1 : 0);

// ---------- Beispielantworten statt Haiku: Im Showcase geht nichts ins Netz ----------

const KNOWN = { Drogerie: 'food', Brettspielabend: 'free', 'Taschenbuch Krimi': 'book' };
export const sort = (d, buys) => buys.flatMap(t => {
  const g = KNOWN[t.title] ? { cat: KNOWN[t.title], art: t.title === 'Taschenbuch Krimi' ? 'buch' : null } : guess(d, 'buy', t.title);
  return g.cat ? [{ id: t.id, cat: g.cat, art: g.art }] : [];
});
export function review(d) {
  const y = bestYear(), ms = year(d, y).filter(Boolean), hab = habits(d, y), f = food(d, y), saved = sum(ms, m => m.saved), income = sum(ms, m => m.income), last = month(d, base(d));
  const high = ms.reduce((a, m) => m.spent > a.spent ? m : a), bad = hab.rated.filter(t => t.rate === 2);
  return [
    `${y} hast du ${eur(saved, 0)} gespart, das sind ${Math.round(saved / income * 100)} % deiner Einnahmen. Am teuersten war der ${monthName(high.ym)} mit ${eur(high.spent, 0)}.`,
    `Bei Lebensmitteln wirfst du wenig weg: ${eur(f.total, 0)} von ${eur(f.bought, 0)}.${bad.length ? ` Deine ${bad.length} Fehlkäufe haben zusammen ${eur(sum(bad, t => t.amount), 0)} gekostet.` : ''}`,
    `Im ${monthName(last.ym)} liegen Restaurant und Kultur bisher bei ${eur(catSpent(last, 'rest'), 0)}. Setz größere Technikkäufe zuerst auf die Wunschliste. Die Wartezeit hätte dir die meisten Fehlkäufe erspart.`
  ].join('\n\n');
}
