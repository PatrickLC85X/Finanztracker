import { ARTS, CAT_ARTS, INCOME, RATES, backupAge, backupDue, base, catSpent, daysLeft, dueOn, firstMonth, firstYear, food, groupSum, guess, habits, investMonth, itemAt, lastYear, limitAt, month, monthly, nextDue, nextRate, open, parseEntry, rateLater, real, spentUntil, thirds, toRate, verAt, waited, wishReady, year, yearlyFix } from './calc.js';
import { COLORS, getApiKey, getPin } from './store.js';
import { DAYS, MONTHS, addYm, cents, dayDiff, dayLong, eur, h, local, monthLong, monthName, pct, plain, sum, thisMonth, today, ymOf } from './util.js';

const icon = (d, cls = '') => h`<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const LEFT = 'M14.5 5.5 8 12l6.5 6.5', RIGHT = 'M9.5 5.5 16 12l-6.5 6.5', DOWN = 'M5.5 9l6.5 6.5L18.5 9';
const dot = color => h`<span class="dot" aria-hidden="true" ${color ? h`style="--c:${color}"` : ''}></span>`;
const catOf = (d, t) => d.cats.find(c => c.id === t.cat);
const input = cents => cents ? plain(cents) : '';
const shine = c => `linear-gradient(100deg,color-mix(in srgb,${c} 72%,#020617),${c} 70%,color-mix(in srgb,${c} 82%,#FFF))`;
const lacquer = (c, i) => `linear-gradient(90deg,rgba(255,255,255,.3),rgba(255,255,255,0) 45%),color-mix(in srgb,${c} ${[100, 78, 90, 68][i % 4]}%,#020617)`;

const NAV = [['monat', 'Monat', 'M4 6.5h16v13H4zM4 10.5h16M8.5 4v4M15.5 4v4'], ['fixkosten', 'Fixkosten', 'M4 7h16M4 12h16M4 17h16M8 5v4M15 10v4M10.5 15v4'], null, ['analyse', 'Analyse', 'M4 19.5h16M6.5 16v-5M12 16V5M17.5 16V8.5'], ['archiv', 'Archiv', 'M5 4.5h3.5v15H5zM8.5 4.5H12v15H8.5zM13.8 5.9l3.3-.9 3.7 14-3.3.9z']];
const nav = on => h`<nav class="nav" aria-label="Hauptnavigation">${NAV.map(n => n
  ? h`<a href="#/${n[0]}" ${n[0] === on ? h`aria-current="page"` : ''}>${icon(n[2])}${n[1]}</a>`
  : h`<a class="plus" href="#/eintragen" aria-label="Neue Buchung eintragen">${icon('M12 5v14M5 12h14')}</a>`)}</nav>`;
const page = (key, head, body, tab) => h`<div class="app" data-key="${key}">${head}${body}${tab ? nav(tab) : ''}</div>`;
const sub = (title, hint) => h`<header class="head sub"><button class="back" data-act="back" aria-label="Zurück">${icon(LEFT)}</button><h1>${title}</h1>${hint ? h`<p class="hint" aria-live="polite">${hint}</p>` : ''}</header>`;
const link = (to, a, b) => h`<a class="link" href="#/${to}"><span>${a}</span><span>${b}</span>${icon(RIGHT, 's')}</a>`;
const stat = (n, v, extra) => h`<div><dt>${n}</dt><dd>${v}</dd>${extra ? h`<dd class="small">${extra}</dd>` : ''}</div>`;
const tabs = (act, list, on, cls = '') => h`<div class="tabs ${cls}" role="group">${list.map(([k, n]) => h`<button data-act="${act}" data-arg="${k}" aria-pressed="${String(k === on)}">${n}</button>`)}</div>`;
const flip = (act, on, label, cls = 'line', arg = '') => h`<button class="${cls}" role="switch" aria-checked="${String(!!on)}" data-act="${act}" data-arg="${arg}">${label}<span class="sw"></span></button>`;

function bigEuro(cents, max = 76) {
  const [a, b] = plain(cents).split(','), size = Math.round(max * Math.min(1, 5.2 / (a.length + 1.4)));
  return h`<div class="big metal ${cents < 0 ? 'neg' : ''}" style="font-size:${size}px">${a}<small>,${b} €</small></div>`;
}
const splitBar = parts => { const all = sum(parts, p => Math.max(0, p.v)) || 1; return h`<div class="split" aria-hidden="true">${parts.map(p => h`<i style="width:${Math.max(0, p.v) / all * 100}%;--c:${p.bg ?? p.c}"></i>`)}</div>`; };
const splitLegend = parts => h`<div class="legend">${parts.map(p => h`<div><div class="n">${dot(p.c)}${p.n}</div><div class="v ${p.v < 0 ? 'wine' : ''}">${p.t ?? eur(p.v)}</div>${p.s ? h`<div class="small">${p.s}</div>` : ''}</div>`)}</div>`;
const thinBar = (n, v, share) => h`<div class="bars"><div class="pair"><span class="any">${n}</span><span class="b nw">${v}</span></div><i class="thin" style="width:${share ? Math.max(1, share * 100) : 0}%" aria-hidden="true"></i></div>`;
const NAVY = 'linear-gradient(100deg,#020617,#0A1E3F)';

// ---------- Startseite ----------

function curve(m, ui) {
  const cur = m.ym === thisMonth(), end = cur ? +today().slice(8) : m.ym > thisMonth() ? 1 : m.days, day = Math.min(ui.day ?? end, end);
  const top = Math.max(m.budget, m.spent, 10000) * 1.08, step = [5000, 10000, 20000, 25000, 50000, 100000, 200000, 500000, 1000000, 2500000, 10000000, 100000000, 1000000000].find(s => top / s <= 4) ?? top;
  const x = d => (d - 1) / (m.days - 1) * 346, y = v => 162 - v / top * 150, s = [...Array(end)].map((_, i) => spentUntil(m, i + 1));
  let line = `M0 ${y(s[0])}`;
  for (let d = 2; d <= end; d++) { const c = (x(d) + x(d - 1)) / 2; line += `C${c} ${y(s[d - 2])} ${c} ${y(s[d - 1])} ${x(d)} ${y(s[d - 1])}`; }
  const ideal = Math.round(m.budget * day / m.days), diff = ideal - s[day - 1], scrubbed = ui.day != null && day !== end;
  const grid = []; for (let v = step; v < top; v += step) grid.push(v);
  const text = scrubbed ? `${day}. ${monthName(m.ym)}: ${eur(s[day - 1], 0)} ausgegeben${m.budget > 0 ? `, ideal ${eur(ideal, 0)}` : ''}`
    : m.budget <= 0 ? `${eur(s[day - 1], 0)} ausgegeben.`
    : cur ? `Du liegst ${eur(Math.abs(diff), 0)} ${diff >= 0 ? 'unter' : 'über'} der Ideallinie.` : `${eur(m.spent, 0)} von ${eur(m.budget, 0)} ausgegeben.`;
  return h`<section class="sec"><h2>Monatsverlauf</h2><p class="hint ${diff < 0 && m.budget > 0 && !scrubbed ? 'wine' : ''}" aria-live="polite">${text}</p>
<svg class="chart" data-scrub="${m.days}" data-end="${end}" role="img" aria-label="${text}" viewBox="0 0 346 190">
<defs><linearGradient id="metal" gradientUnits="userSpaceOnUse" x1="0" y1="162" x2="346" y2="20"><stop offset="0" stop-color="#020617"/><stop offset=".45" stop-color="#0A1E3F"/><stop offset="1" stop-color="#1D4ED8"/></linearGradient><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D4ED8" stop-opacity=".13"/><stop offset="1" stop-color="#1D4ED8" stop-opacity="0"/></linearGradient></defs>
<path d="M0 162H346${grid.map(v => `M0 ${y(v)}H346`).join('')}" stroke="#0A1E3F" stroke-opacity=".08"/>
${grid.map(v => h`<text x="0" y="${y(v) - 5}" font-size="11" fill="#56627A">${eur(v, 0)}</text>`)}
<path d="${line}L${x(end)} 162H0Z" fill="url(#fade)"/>
<path d="${m.budget > 0 ? `M0 ${y(m.budget / m.days)}L346 ${y(m.budget)}` : 'M0 0'}" fill="none" stroke="#6B7890" stroke-width="1.35" stroke-dasharray="3 5" stroke-linecap="round"/>
<path d="${line}" fill="none" stroke="url(#metal)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${scrubbed ? `M${x(day)} 12V162` : 'M0 0'}" stroke="#0A1E3F" stroke-opacity=".25"/>
<circle cx="${x(day)}" cy="${y(s[day - 1])}" r="5" fill="#0A1E3F" stroke="#FFF" stroke-width="2.5"/>
${[1, 10, 20, m.days].map((d, i) => h`<text x="${x(d)}" y="182" text-anchor="${['start', 'middle', 'middle', 'end'][i]}" font-size="11" fill="#56627A">${d}.</text>`)}
</svg><div class="keyline"><span><i class="solid"></i>Ausgaben</span>${m.budget > 0 ? h`<span><i class="dash"></i>Ideallinie</span>` : ''}</div></section>`;
}

function budgets(d, m) {
  const loose = sum(m.buys.filter(t => !t.cat), t => t.amount);
  const rows = d.cats.map(c => ({ c, s: catSpent(m, c.id), lim: limitAt(c, m.ym) })).filter(r => r.s || (!r.c.gone && r.lim));
  return h`<section class="sec"><div class="pair" style="align-items:center"><h2>Budgets</h2><a class="txt" href="#/budgets">Anpassen</a></div>
${rows.map(({ c, s, lim }) => { const over = lim && s > lim; return h`<div style="padding:11px 0"><div class="pair" style="font-size:14px"><span class="any">${c.name}</span><span class="b nw ${over ? 'wine' : ''}">${lim ? over ? `${eur(s - lim)} drüber` : `noch ${eur(lim - s)}` : eur(s)}</span></div>
${lim ? h`<div class="track" aria-hidden="true"><i style="width:${over ? lim / s * 100 : s / lim * 100}%;background:${shine(c.color)}"></i>${over ? h`<i style="flex:1;background:linear-gradient(100deg,#4A0819,#8A1734)"></i>` : ''}</div>` : ''}
<div class="small" style="margin-top:5px">${lim ? `${eur(s)} von ${eur(lim, lim % 100 ? 2 : 0)}` : 'Ohne Limit'}</div></div>`; })}
${rows.length ? '' : h`<p class="hint">Noch keine Limits festgelegt.</p>`}
${loose ? h`<div class="pair" style="padding-top:12px;font-size:14px;color:var(--mute)"><span>Noch nicht einsortiert</span><span>${eur(loose)}</span></div>` : ''}</section>`;
}

const describe = (d, t) => {
  if (t.type === 'waste') return h`${dot()}Weggeworfen, nicht im Budget`;
  if (t.type === 'in') return h`${dot('#0A1E3F')}Extra-Einnahme, ${(INCOME.find(k => k[0] === t.kind) ?? INCOME[3])[1]}`;
  const c = catOf(d, t);
  return h`${dot(c?.color)}${c ? c.name : 'Noch nicht einsortiert'}`;
};

function home(d, ui) {
  const m = month(d, ui.month), cur = ui.month === base(d), soon = ui.month > thisMonth(), left = daysLeft(ui.month), due = toRate(d).length, loose = open(d);
  const ready = d.wishes.filter(w => !w.dropped && wishReady(w)).length, wishes = d.wishes.filter(w => !w.dropped).length;
  const days = [...new Set(m.tx.map(t => t.date))].sort().reverse(), shown = ui.all ? days : days.slice(0, 5), now = soon ? 0 : +today().slice(8), wealth = d.account + d.etf + d.stocks;
  const setup = cur && !m.salary && !m.fix;
  return page('monat', h`<header style="padding:calc(22px + env(safe-area-inset-top,0px)) 22px 0">
<div class="pair" style="align-items:center"><div style="font-size:13px;color:var(--mute)">${soon ? `Startet am ${dayLong(`${d.start}-01`)}` : cur ? 'Mein aktueller Monat' : 'Rückblick'}</div><a href="#/bewerten" class="txt" style="font-size:13px;gap:8px">Alter Kauf bewerten${due ? h`<span class="count">${due}</span>` : ''}</a></div>
<div class="pair" style="align-items:center;margin-top:6px"><h1>${monthLong(ui.month)}</h1><div class="step"><button data-act="month" data-arg="-1" aria-label="Vorheriger Monat" ${ui.month <= firstMonth(d) ? h`disabled` : ''}>${icon(LEFT)}</button><button data-act="month" data-arg="1" aria-label="Nächster Monat" ${cur ? h`disabled` : ''}>${icon(RIGHT)}</button></div></div></header>`,
  h`<section class="card hero" aria-label="Restbudget"><div class="lab">${m.tracked ? cur ? 'Frei verfügbar' : 'Übrig geblieben' : 'Ausgegeben'}</div>${bigEuro(m.tracked ? m.free : m.spent)}
${cur ? h`<div class="keys" role="img" aria-label="Noch ${left} von ${m.days} Tagen">${[...Array(m.days)].map((_, i) => h`<i class="${i + 1 < now ? 'past' : i + 1 === now ? 'now' : ''}"></i>`)}</div>
<div class="pair" style="margin-top:10px;font-size:14px;color:var(--text)"><span>${soon ? `${left} Tage` : left === 1 ? 'Letzter Tag' : `Noch ${left} Tage`}</span><span><span style="font-weight:600;color:var(--ink)">${eur(Math.max(0, Math.floor(m.free / left)))}</span> pro Tag</span></div>` : ''}
${m.tracked ? h`<dl class="stats">${stat('Einnahmen', eur(m.income), m.extra ? `davon ${eur(m.extra)} extra` : '')}${stat('Fixkosten', eur(m.fix))}${stat('Gespart / Investiert', eur(m.invest))}${stat('Variabel ausgegeben', eur(m.spent))}</dl>` : h`<p class="hint">Vor deinem Start am ${dayLong(`${d.start}-01`)} ${d.start.slice(0, 4)}. Dieser Monat zählt nirgends mit.</p>`}</section>
<div style="height:14px"></div>
${setup ? link('fixkosten', 'Gehalt und Fixkosten eintragen', 'Los gehts') : ''}
${!cur && m.tracked ? link(`abschluss/${ui.month}`, 'Monatsabschluss', 'Ansehen') : ''}
${loose.length ? link('einsortieren', loose.length === 1 ? '1 Kauf einsortieren' : `${loose.length} Käufe einsortieren`, eur(sum(loose, t => t.amount))) : ''}
${cur && backupDue(d) ? link('einstellungen', 'Sicherung fällig', `seit ${backupAge(d) - 30 || 'heute'}${backupAge(d) > 30 ? (backupAge(d) === 31 ? ' Tag' : ' Tagen') : ''}`) : ''}
${link('sparen', 'Sparkonto und Depots', wealth ? eur(wealth) : 'Eintragen')}
${link('wunschliste', 'Wunschliste', ready ? `${ready} bereit` : wishes ? `${wishes} gemerkt` : 'Leer')}
${curve(m, ui)}${budgets(d, m)}
<section class="sec" style="padding-bottom:28px"><h2>Buchungen</h2>${m.tx.length ? '' : h`<p class="hint">Noch nichts eingetragen. Tippe unten auf das Plus.</p>`}${m.tx.length ? h`<p class="hint">Tippe auf eine Zeile, um sie zu ändern oder zu löschen.</p>` : ''}
${shown.map(date => h`<div class="day" data-key="${date}"><div>${+date.slice(8)}<small>${DAYS[local(date).getDay()].slice(0, 2)}</small></div><div>${m.tx.filter(t => t.date === date).reverse().map(t => h`<a class="tx" href="#/buchung/${t.id}"><span class="any">${t.title}<span class="meta">${describe(d, t)}</span></span><span class="go">${t.type === 'in' ? '+' : ''}${eur(t.amount)}${icon(RIGHT, 's')}</span></a>`)}</div></div>`)}
${days.length > 5 ? h`<button class="txt" data-act="all">${ui.all ? 'Weniger anzeigen' : `Alle ${m.tx.length} Buchungen anzeigen`}</button>` : ''}</section>`, 'monat');
}

// ---------- Eintragen ----------

/** Rechnet den Entwurf der Schnellerfassung in eine Buchung um. */
export function draftEntry(d, ui) {
  const f = ui.draft, { amount, rest } = f.id ? { amount: cents(f.amount), rest: f.title.trim() } : parseEntry(f.text), g = guess(d, f.mode, rest);
  if (f.mode === 'waste') return { type: 'waste', amount, title: 'Lebensmittel im Müll', date: f.date, cat: null, art: null, kind: null, later: false };
  if (f.mode === 'in') { const kind = f.kind ?? g.kind; return { type: 'in', amount, title: (f.id ? rest : g.title) || INCOME.find(k => k[0] === kind)[1], date: f.date, cat: null, art: null, kind, later: false }; }
  const cat = f.cat === undefined ? g.cat : f.cat, arts = CAT_ARTS[cat] ?? [], art = f.art === undefined ? g.art : f.art;
  return { type: 'buy', amount, title: f.id ? rest : g.title, date: f.date, cat, art: arts.includes(art) ? art : null, kind: null, later: f.later ?? rateLater(cat) };
}

const artPicker = (act, id, cat, art) => (CAT_ARTS[cat] ?? []).length ? h`<div role="group" aria-label="Art fürs Archiv" style="display:flex;align-items:center;gap:18px;font-size:13px"><span style="flex:1;color:var(--mute)">Im Archiv unter</span>${[...CAT_ARTS[cat].map(a => [a, ARTS.find(x => x[0] === a)[2]]), ['', 'Nicht']].map(([a, n]) => h`<button class="pick" data-act="${act}" data-arg="${id}|${a}" aria-pressed="${String((art ?? '') === a)}">${n}</button>`)}</div>` : '';

function entrySheet(d, ui) {
  const f = ui.draft, e = draftEntry(d, ui), old = f.id ? d.tx.find(t => t.id === f.id) : null, c = d.cats.find(x => x.id === e.cat), buy = e.type === 'buy';
  const ym = ymOf(f.date), m = month(d, ym), effect = t => t.type === 'buy' ? -t.amount : t.type === 'in' ? t.amount : 0;
  const after = m.free + effect(e) - (old && ymOf(old.date) === ym ? effect(old) : 0);
  const lim = c ? limitAt(c, ym) : 0, spent = c ? catSpent(m, c.id) + e.amount - (old && old.cat === c.id && ymOf(old.date) === ym ? old.amount : 0) : 0, over = lim && spent > lim;
  const kind = INCOME.find(k => k[0] === e.kind), ok = e.amount > 0 && !!e.title;
  const list = buy ? d.cats.filter(x => !x.gone || x.id === e.cat).map(x => [x.id, x.name, x.color]) : INCOME.map(k => [k[0], k[1], '#0A1E3F']);
  return h`<button class="scrim" data-act="back" aria-label="Schließen"></button><section class="sheet" data-key="eintragen" role="dialog" aria-label="${old ? 'Buchung bearbeiten' : 'Neue Buchung'}">
<div style="display:flex;gap:22px;font-size:14px">${[['buy', 'Ausgabe'], ['in', 'Einnahme'], ['waste', 'Weggeworfen']].filter(x => !old || x[0] === e.type).map(([k, n]) => h`<button class="pick" data-act="mode" data-arg="${k}" aria-pressed="${String(k === f.mode)}">${old ? `${n} bearbeiten` : n}</button>`)}</div>
${old ? h`<div class="two"><label class="f ${e.type === 'waste' ? 'vh' : ''}"><span>Name</span><input id="e-name" data-in="draftField" data-arg="title" data-enter="saveEntry" autocomplete="off" value="${f.title}"></label><label class="f"><span>Betrag in €</span><input id="e-betrag" data-in="draftField" data-arg="amount" data-enter="saveEntry" inputmode="decimal" autocomplete="off" value="${f.amount}"></label></div>` : h`<label class="vh" for="eingabe">Was möchtest du eintragen?</label><input id="eingabe" data-in="draft" data-enter="saveEntry" autocomplete="off" enterkeyhint="done" ${f.mode === 'waste' ? h`inputmode="decimal"` : ''} value="${f.text}" placeholder="${f.mode === 'waste' ? 'Geschätzter Betrag' : f.mode === 'in' ? '45 Kleinanzeigen Monitor' : '50 Netto Lebensmittel'}" style="height:46px;margin-top:4px;font-size:19px;letter-spacing:-.015em">`}
<div class="pair" style="margin-top:26px;align-items:baseline"><div class="any b" style="font-size:17px;letter-spacing:-.015em">${e.title || (e.amount ? 'Was war es?' : 'Betrag und was es war')}</div><div class="metal b nw" style="flex:none;font-size:${e.amount >= 10000000 ? 26 : 38}px;line-height:1.1;letter-spacing:-.05em;padding-right:3px">${e.type === 'in' ? '+' : ''}${eur(e.amount)}</div></div>
<div style="margin-top:14px">${e.type === 'waste' ? '' : h`<button class="sline" data-act="kinds" aria-expanded="${String(!!f.open)}">${dot(buy ? c?.color : '#0A1E3F')}<span class="grow">${buy ? c ? c.name : 'Später einsortieren' : kind[1]}</span><span class="act">${f.open ? 'Fertig' : buy && !c ? 'Selbst wählen' : 'Ändern'}</span></button>
${f.open ? h`<div class="dots">${list.map(([id, n, col]) => h`<button data-act="kind" data-arg="${id}" aria-pressed="${String(id === (buy ? e.cat : e.kind))}">${dot(col)}${n}</button>`)}${buy ? h`<button data-act="kind" data-arg="" aria-pressed="${String(!e.cat)}">${dot()}Später</button>` : ''}</div>` : ''}`}
${buy ? artPicker('draftArt', '', e.cat, e.art) : ''}
<label class="sline datein"><span class="grow">${f.date === today() ? 'Heute, ' : ''}${dayLong(f.date)}${f.date.slice(0, 4) === today().slice(0, 4) ? '' : ` ${f.date.slice(0, 4)}`}</span><span class="act">Ändern</span><input id="datum" type="date" aria-label="Datum" data-in="draftDate" value="${f.date}" max="${today()}"></label>
${buy ? flip('draftLater', e.later, h`<span class="grow">In 6 Monaten bewerten</span>`, 'sline') : ''}</div>
<div style="padding:14px 0 18px;border-top:1px solid var(--line);font-size:13px;line-height:19px;color:var(--text)">${e.type === 'waste' ? 'Wird nicht vom Budget abgezogen und zählt nur in der Analyse.' : m.tracked ? h`<div>${ym === thisMonth() ? 'Danach sind noch' : `Im ${monthName(ym)} bleiben damit`} <span class="${after < 0 ? 'wine b' : ''}">${eur(after)}</span> ${ym === thisMonth() ? 'frei verfügbar' : 'übrig'}.</div>` : h`<div>Vor deinem Start am ${dayLong(`${d.start}-01`)} ${d.start.slice(0, 4)}, zählt deshalb nirgends mit.</div>`}
${buy && m.tracked ? c ? lim ? h`<div class="${over ? 'wine b' : ''}">${c.name}: ${over ? `${eur(spent - lim)} über dem Limit` : `noch ${eur(lim - spent)}`}</div>` : '' : h`<div>Der Kauf bleibt offen, bis du ihn einsortierst.</div>` : e.type === 'in' && m.tracked ? h`<div>Wird als Extra-Einnahme gesondert gemerkt.</div>` : ''}</div>
<button class="main" data-act="saveEntry" ${ok ? '' : h`disabled`}>${old ? 'Speichern' : 'Eintragen'}</button>
${old ? h`<button class="txt wine" style="width:100%;margin-top:6px;justify-content:center" data-act="delEntry">Löschen</button>` : ''}</section>`;
}

function savingSheet(d, ui) {
  const ym = investMonth(d, ui.month), m = month(d, ym), cur = ym === base(d);
  const field = (id, act, name, hint, v) => h`<label class="save"><span>${name}<span class="small" style="display:block;font-size:13px">${hint}</span></span><span class="eur"><input id="${id}" data-in="${act}" data-enter="back" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${input(v)}">€</span></label>`;
  return h`<button class="scrim" data-act="back" aria-label="Schließen"></button><section class="sheet" data-key="sparen" role="dialog" aria-label="Sparen"><h1>Sparen</h1>
${field('konto', 'account', 'Sparkonto', 'Aktueller Stand', d.account)}${field('etf', 'etf', 'ETF-Depot', 'Gesamtwert', d.etf)}${field('depot', 'stocks', 'Aktien-Depot', 'Gesamtwert', d.stocks)}
<div class="save b"><span>Zusammen</span><span style="font-size:19px;letter-spacing:-.02em" aria-live="polite">${eur(d.account + d.etf + d.stocks)}</span></div>
<h2 style="margin:22px 0 10px">Neu investiert</h2>${field('aktien', 'invest', 'In Aktien investiert', `Im ${monthLong(ym)}`, m.invest)}
<div style="padding:14px 0 18px;border-top:1px solid var(--line);font-size:13px;line-height:19px;color:var(--text)" aria-live="polite">Investiertes zählt als gespart. Damit ${cur ? 'sind noch' : 'blieben'} ${eur(m.free)} ${cur ? 'frei verfügbar' : 'übrig'}. Sparkonto und Depots ändern dein Budget nicht.</div>
<button class="main" data-act="back">Fertig</button></section>`;
}

function sorting(d, ui) {
  const loose = open(d), ids = [...new Set([...ui.sorted, ...loose.map(t => t.id)])], rows = ids.map(id => d.tx.find(t => t.id === id)).filter(Boolean), n = loose.length, key = getApiKey();
  return page('einsortieren', sub('Käufe einsortieren', n === 0 ? 'Alles hat eine Kategorie.' : n === 1 ? 'Ein Kauf ist noch offen.' : `${n} Käufe sind noch offen.`),
    h`<main class="fillcol" style="padding-top:14px"><div>${rows.map(t => { const c = catOf(d, t), isOpen = ui.sortOpen === t.id; return h`<div style="border-bottom:1px solid var(--line)" data-key="${t.id}">
<button data-act="sortOpen" data-arg="${t.id}" aria-expanded="${String(isOpen)}" style="width:100%;padding:16px 0 14px"><span class="pair b" style="font-size:17px;line-height:22px;letter-spacing:-.015em"><span class="any">${t.title}</span><span class="nw">${eur(t.amount)}</span></span><span class="meta" style="margin-top:3px;font-size:13px;line-height:18px">${dot(c?.color)}<span>${c ? c.name : 'Noch nicht einsortiert'}</span><span class="nw" style="margin-left:auto">${DAYS[local(t.date).getDay()].slice(0, 2)}, ${dayLong(t.date)}</span></span></button>
${isOpen ? h`<div class="dots two" role="group" aria-label="Kategorie wählen">${d.cats.filter(x => !x.gone).map(x => h`<button data-act="sort" data-arg="${t.id}|${x.id}" aria-pressed="${String(x.id === t.cat)}">${dot(x.color)}<span class="any">${x.name}</span></button>`)}</div>` : ''}${t.cat ? artPicker('sortArt', t.id, t.cat, t.art) : ''}</div>`; })}</div>
<div class="end">${ui.busy === 'sort' ? '' : ui.error ? h`<p class="hint wine" role="alert" style="margin-bottom:14px">${ui.error}</p>` : h`<p class="hint" style="margin-bottom:14px;font-size:13px">${n ? key ? 'Haiku ordnet nur zu, was du offen lässt. Dafür gehen Titel und Betrag an Anthropic.' : 'Für Haiku fehlt noch dein API-Key. Von Hand geht es auch ohne.' : 'Tippe auf einen Kauf, wenn etwas nicht passt.'}</p>`}
${n ? key ? h`<button class="main" data-act="autoSort" ${ui.busy ? h`disabled` : ''}>${ui.busy === 'sort' ? 'Haiku sortiert …' : 'Von Haiku einsortieren lassen'}</button>` : h`<a class="main" href="#/einstellungen">API-Key eintragen</a>` : h`<button class="main" data-act="back">Fertig</button>`}</div></main>`);
}

// ---------- Fixkosten und Budgets ----------

const EVERY = [[1, 'Monatlich'], [3, 'Vierteljährlich'], [12, 'Jährlich']];

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function fixItem(i, v, ym) {
  const often = v.every === 3 ? 'Vierteljährlich' : 'Jährlich', info = v.paused ? 'Pausiert' : v.every === 1 ? 'Monatlich' : !v.amount ? often : v.spread ? `${often}, ${eur(monthly(v, ym))} im Monat` : `${often}, voll im ${monthName(nextDue(v, ym))}`;
  return h`<div class="item" data-key="${i.id}"><label class="grow any" for="a${i.id}" ${v.paused ? h`style="opacity:.55"` : ''}>${v.name}<span class="small" style="display:block;line-height:16px">${info}</span></label><span class="eur"><input id="a${i.id}" data-in="itAmount" data-arg="${i.id}" aria-label="${v.name}, Betrag in Euro" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${input(v.amount)}" style="width:78px">€</span><a class="act tap" href="#/posten/${i.id}" aria-label="${v.name} ändern">Ändern</a></div>`;
}

function costs(d, ui, tab) {
  const ym = base(d), m = month(d, ym), free = m.salary - m.fix - m.invest, groups = d.groups.filter(g => !g.end), cats = d.cats.filter(c => !c.gone);
  const parts = [{ n: 'Fixkosten', v: m.fix, c: '#0A1E3F', bg: NAVY }, { n: 'Investiert', v: m.invest, c: '#1D4ED8' }, { n: 'Bleibt frei', v: free, c: '#C2CDDC' }];
  const limits = sum(cats, c => limitAt(c, ym)), rest = free - limits;
  const fix = () => h`<p class="hint" style="padding:4px 6px 14px">Tippe auf eine Kategorie und trag die Beträge ein.</p>
${groups.map(g => { const isOpen = ui.group === g.id, items = g.items.map(i => [i, itemAt(i, ym)]).filter(x => x[1]); return h`<section class="panel" data-key="${g.id}"><button class="ptop" data-act="group" data-arg="${g.id}" aria-expanded="${String(isOpen)}"><span class="grow any"><span class="ptitle">${g.name}</span><span class="small" style="display:block">${plural(items.length, 'Posten', 'Posten')}</span></span><span class="ptitle nw">${eur(groupSum(g, ym))}</span>${icon(DOWN, 's')}</button>
${isOpen ? h`<div class="items">${items.map(([i, v]) => fixItem(i, v, ym))}</div><div class="tools"><button class="ghost" data-act="itAdd" data-arg="${g.id}">Posten hinzufügen</button><a class="ghost" href="#/kategorie/${g.id}">Kategorie ändern</a></div>` : ''}</section>`; })}
<button class="ghost wide" data-act="grAdd">Neue Kategorie</button>`;
  const bud = () => h`<p class="hint ${rest < 0 ? 'wine' : ''}" aria-live="polite" style="padding:4px 6px 14px">${!limits ? 'Trag ein, wie viel du pro Kategorie im Monat ausgeben willst. Leer heißt ohne Limit.' : rest >= 0 ? `${eur(limits)} auf Kategorien verteilt. ${eur(rest)} bleiben ohne festes Budget.` : `Du verteilst ${eur(-rest)} mehr, als frei bleibt.`}</p>
<section class="panel"><div class="items" style="border:0">${cats.map(c => { const v = limitAt(c, ym); return h`<div class="item" data-key="${c.id}">${dot(c.color)}<label class="grow any" for="b${c.id}">${c.name}</label><span class="eur"><input id="b${c.id}" data-in="limit" data-arg="${c.id}" aria-label="${c.name}, Monatslimit in Euro" inputmode="decimal" autocomplete="off" placeholder="0" value="${v ? plain(v, v % 100 ? 2 : 0) : ''}" style="width:72px">€</span><a class="act tap" href="#/budget/${c.id}" aria-label="${c.name} ändern">Ändern</a></div>`; })}</div></section>
<button class="ghost wide" data-act="catAdd">Neue Kategorie</button>`;
  return page('fixkosten', h`<header class="head"><h1>Fixkosten &amp; Budgets</h1></header>`,
    h`<section class="card" aria-label="Aufteilung" style="margin:20px 16px 0"><label class="pair" style="align-items:center;font-size:15px"><span>Gehalt <span style="font-size:13px;color:var(--mute)">am 1. automatisch</span></span><span class="eur"><input id="gehalt" data-in="salary" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${input(m.salary)}" style="width:96px">€</span></label>${splitBar(parts)}${splitLegend(parts)}</section>
<div style="padding:24px 22px 0">${tabs('costTab', [['fixkosten', 'Fixkosten'], ['budgets', 'Budgets']], tab)}</div><main style="padding:6px 16px 32px">${tab === 'budgets' ? bud() : fix()}</main>`, 'fixkosten');
}

// ---------- Bearbeiten und Löschen ----------

const FORMS = { posten: ['Posten', 'Name'], kategorie: ['Kategorie', 'Name der Kategorie'], budget: ['Budget-Kategorie', 'Name der Kategorie'], wunsch: ['Wunsch', 'Name'] };
export const isForm = name => name in FORMS;

function formSheet(d, ui) {
  const f = ui.form, [what, label] = FORMS[f.kind], money = f.kind === 'posten' || f.kind === 'wunsch', ym = base(d), amount = cents(f.amount ?? '');
  const title = f.id ? `${what} ändern` : f.kind === 'posten' ? 'Neuer Posten' : 'Neue Kategorie';
  const ok = f.name.trim() && (f.kind !== 'wunsch' || amount);
  const name = h`<label class="f"><span>${label}</span><input id="f-name" data-in="form" data-arg="name" data-enter="saveForm" autocomplete="off" value="${f.name}"></label>`;
  return h`<button class="scrim" data-act="back" aria-label="Schließen"></button><section class="sheet" data-key="${f.kind}" role="dialog" aria-label="${title}"><h1>${title}</h1>
${money ? h`<div class="two">${name}<label class="f"><span>Betrag in €</span><input id="f-betrag" data-in="form" data-arg="amount" data-enter="saveForm" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${f.amount}"></label></div>` : name}
${f.kind === 'posten' ? h`<div class="pair" role="group" aria-label="Intervall" style="margin-top:12px;font-size:14px">${EVERY.map(([k, n]) => h`<button class="pick" data-act="formSet" data-arg="every|${k}" aria-pressed="${String(k === f.every)}">${n}</button>`)}</div>
${f.every > 1 ? h`<label class="line"><span>Fällig ab</span><select id="f-start" data-in="formStart" data-value="${f.start}" style="width:112px">${MONTHS.map((n, k) => h`<option value="${k}" ${k === f.start ? h`selected` : ''}>${n}</option>`)}</select></label>${flip('formFlip', f.spread, 'Auf Monate verteilen', 'line', 'spread')}` : ''}${flip('formFlip', f.paused, 'Pausieren', 'line', 'paused')}` : ''}
${f.kind === 'budget' ? h`<div class="pair" role="group" aria-label="Farbe wählen" style="margin:12px -6px 0">${COLORS.map(([n, x]) => h`<button data-act="formSet" data-arg="color|${x}" aria-label="${n}" aria-pressed="${String(x === f.color)}" style="width:38px;height:44px;display:grid;place-items:center"><span style="width:20px;height:20px;border-radius:50%;background:${x};box-shadow:${x === f.color ? '0 0 0 2px #FFF,0 0 0 3.5px #0A1E3F' : 'inset 0 1px 1px rgba(255,255,255,.4)'}"></span></button>`)}</div>` : ''}
${f.kind === 'wunsch' ? h`<div style="display:flex;gap:22px;margin-top:8px;font-size:14px">${[14, 30].map(w => h`<button class="pick" data-act="formSet" data-arg="wait|${w}" aria-pressed="${String(w === f.wait)}">${w} Tage warten</button>`)}</div>` : ''}
<p class="hint" style="margin:12px 0 18px;font-size:13px">${f.kind === 'posten' ? `Gilt ab ${monthLong(ym)}. Frühere Monate bleiben, wie sie sind.` : ''}</p>
<button class="main" data-act="saveForm" ${ok ? '' : h`disabled`}>${f.id ? 'Speichern' : 'Hinzufügen'}</button>
${f.id && f.kind !== 'wunsch' ? h`<button class="txt wine" style="width:100%;margin-top:6px;justify-content:center" data-act="askDelete">${what} löschen</button>` : ''}</section>`;
}

function deleteSheet(d, ui) {
  const { kind, id } = ui.ask, ym = monthLong(base(d)), g = d.groups.find(x => x.id === id), n = g ? g.items.filter(i => itemAt(i, base(d))).length : 0;
  const name = kind === 'kategorie' ? g.name : kind === 'budget' ? d.cats.find(c => c.id === id).name : itemAt(d.groups.flatMap(x => x.items).find(i => i.id === id), base(d)).name;
  const text = kind === 'kategorie' ? `${n ? `${n === 1 ? 'Der Posten darin wird' : `Alle ${n} Posten darin werden`} mit gelöscht. ` : ''}Ab ${ym} zählt nichts davon mehr.` : kind === 'budget' ? 'Ihr Limit fällt weg. Käufe, die schon darin liegen, bleiben erhalten.' : `Der Posten zählt ab ${ym} nicht mehr.`;
  return h`<button class="scrim" data-act="back" aria-label="Abbrechen"></button><section class="sheet" data-key="loeschen" role="alertdialog" aria-label="Löschen bestätigen"><h1 class="any">„${name}“ löschen?</h1><p style="margin-bottom:22px;font-size:15px;line-height:21px;color:var(--text)">${text}</p><button class="main danger" data-act="doDelete">Ja, löschen</button><button class="txt" style="width:100%;margin-top:6px;justify-content:center" data-act="back">Abbrechen</button></section>`;
}

// ---------- Archiv ----------

const stepper = (act, y, min, max) => h`<div class="step"><button data-act="${act}" data-arg="-1" aria-label="Vorheriges Jahr" ${y <= min ? h`disabled` : ''}>${icon(LEFT)}</button><span>${y}</span><button data-act="${act}" data-arg="1" aria-label="Nächstes Jahr" ${y >= max ? h`disabled` : ''}>${icon(RIGHT)}</button></div>`;

function archive(d, ui) {
  const kind = ui.kind, art = a => ARTS.find(x => x[0] === a), q = ui.query.trim().toLowerCase(), k = art(kind);
  const list = real(d).filter(t => t.type === 'buy' && t.art && +t.date.slice(0, 4) === ui.archYear && (kind === 'alle' || t.art === kind) && t.title.toLowerCase().includes(q)).sort((a, b) => a.date < b.date ? -1 : 1);
  const loose = open(d).length, n = list.length;
  return page('archiv', h`<header class="head"><h1>Archiv</h1>${stepper('archYear', ui.archYear, firstYear(d), lastYear(d))}</header>`,
    h`<div style="margin-top:14px;padding:0 22px">${tabs('kindTab', [...ARTS.map(a => [a[0], a[1]]), ['alle', 'Alle']], kind, 'scroll')}</div>
<section aria-label="Übersicht" style="padding:26px 22px 0"><div class="pair" style="align-items:baseline" aria-live="polite"><div style="display:flex;align-items:baseline;gap:10px"><span class="metal b" style="font-size:60px;line-height:1;letter-spacing:-.055em;padding-right:3px">${n}</span><span style="font-size:17px">${k ? k[n === 1 ? 2 : 1] : n === 1 ? 'Kauf' : 'Käufe'}</span></div><div class="b" style="font-size:17px;letter-spacing:-.02em">${eur(sum(list, t => t.amount))}</div></div>
<div class="shelf" aria-hidden="true" ${n > 60 ? h`style="gap:0"` : ''}>${list.map((t, i) => h`<i style="height:${art(t.art)[4] - [0, 6, 2, 9, 4][i % 5]}px;background:${lacquer(art(t.art)[3], i)}"></i>`)}</div><div class="board" aria-hidden="true"></div></section>
<main style="padding-top:26px"><label style="position:relative;display:block"><span class="vh">Im Archiv suchen</span><span style="position:absolute;left:0;top:11px">${icon('M10.5 4.5a6 6 0 1 0 0 12a6 6 0 0 0 0-12ZM15 15l5 5')}</span><input id="suche" type="search" data-in="query" autocomplete="off" placeholder="Titel suchen" value="${ui.query}" style="height:44px;padding-left:32px"></label>
${[...list].reverse().map((t, i) => h`<a class="row" href="#/buchung/${t.id}" data-key="${t.id}"><span class="spine" aria-hidden="true" style="background:${lacquer(art(t.art)[3], n - 1 - i)}"></span><span class="grow any">${t.title}<span style="display:block;margin-top:1px;font-size:12px;line-height:17px;color:var(--mute)">${k ? '' : `${art(t.art)[2]}, `}${dayLong(t.date)}${t.rate === null ? '' : h`, <span class="${t.rate === 2 ? 'wine' : ''}">${['Oft verwendet', 'Würde ich wieder kaufen', 'Fehlkauf'][t.rate]}</span>`}</span></span><span class="go b">${eur(t.amount)}${icon(RIGHT, 's')}</span></a>`)}
${n ? '' : h`<p style="padding:28px 0 8px;font-size:15px;color:var(--text)">${q ? 'Nichts gefunden. Probiere ein anderes Jahr oder eine andere Art.' : `Hier stehen deine ${k ? k[1] : 'Videospiele, Bücher, Manga und Filme'}, sobald du sie einträgst und einsortierst.`}</p>`}
${loose ? h`<a class="txt" href="#/einsortieren" style="margin-top:8px">${loose === 1 ? '1 Kauf fehlt' : `${loose} Käufe fehlen`} hier vielleicht noch. Jetzt einsortieren</a>` : ''}</main>`, 'archiv');
}

// ---------- Analyse ----------

function finances(d, ui) {
  const y = ui.year, ms = year(d, y), got = ms.filter(Boolean), cur = y === +today().slice(0, 4), one = cur ? month(d, thisMonth()) : null;
  const all = f => sum(got, m => m[f]), box = one ?? { income: all('income'), fix: all('fix'), spent: all('spent'), saved: all('saved'), invest: all('invest'), free: all('free') };
  if (!got.length) return h`<p class="hint">Ab dem ${dayLong(`${d.start}-01`)} ${d.start.slice(0, 4)} siehst du hier, wie viel du sparst und wofür dein Geld weggeht.</p>`;
  const share = v => pct(v, box.income, 1), parts = [['Fixkosten', box.fix, '#0A1E3F'], ['Konsum', box.spent, '#7088AE'], ['Sparen', box.saved, '#1D4ED8']].map(([n, v, c]) => ({ n, v, c, t: share(v), s: eur(v) }));
  const pick = Math.min(ui.pick ?? 11, ms.findLastIndex(Boolean)), sel = ms[pick], top = Math.max(1, ...got.flatMap(m => [m.income, m.fix, m.spent, m.saved])), px = v => Math.max(0, v) / top * 170;
  const fix = yearlyFix(d), hab = habits(d, y), saved = all('saved');
  return h`<section class="card"><h2 class="lab">Sparquote ${cur ? `im ${monthName(thisMonth())}` : y}</h2>${box.income ? h`<div class="big metal ${box.saved < 0 ? 'neg' : ''}" style="font-size:62px">${share(box.saved).slice(0, -2)}<small> %</small></div>${splitBar(parts)}${splitLegend(parts)}<p style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line);font-size:13px;line-height:19px;color:var(--text)">${eur(box.invest)} investiert und ${cur ? 'bisher ' : ''}${eur(box.free)} übrig.</p>` : h`<p class="hint">Trag dein <a href="#/fixkosten" class="b" style="color:var(--navy)">Gehalt</a> ein, dann rechnet die App deine Quoten aus.</p>`}</section>
<section><h2>${y} hast du ${eur(saved, 0)} ${saved < 0 ? 'im Minus' : 'gespart'}</h2><p class="hint">Tippe auf einen Monat.</p>
<div class="year">${ms.map((m, i) => h`<button data-act="pick" data-arg="${i}" aria-pressed="${String(i === pick)}" ${m ? '' : h`disabled`} aria-label="${MONTHS[i]}${m ? `: Einnahmen ${eur(m.income, 0)}, Fixkosten ${eur(m.fix, 0)}, variabel ${eur(m.spent, 0)}, gespart ${eur(m.saved, 0)}` : ''}"><span>${m ? h`<i class="inc" style="height:${px(m.income)}px"></i><i style="height:${px(m.fix)}px;background:linear-gradient(180deg,#17346A,#020617)"></i><i style="height:${px(m.spent)}px;background:linear-gradient(180deg,#8299BC,#5F779B)"></i><i style="height:${px(m.saved)}px;background:linear-gradient(180deg,#4C78F0,#1D4ED8)"></i>` : ''}</span>${MONTHS[i][0]}</button>`)}</div>
<div style="margin-top:16px" aria-live="polite"><div class="b" style="font-size:15px">${monthLong(sel.ym)}</div><div style="margin-top:8px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 24px;font-size:14px">${[['Einnahmen', sel.income, '#C2CEE0'], ['Fixkosten', sel.fix, '#0A1E3F'], ['Variabel', sel.spent, '#7088AE'], ['Gespart', sel.saved, '#1D4ED8']].map(([n, v, c]) => h`<div style="display:flex;align-items:center;gap:7px"><i class="sq" style="--c:${c}"></i><span style="flex:1;color:var(--text)">${n}</span><span class="b ${v < 0 ? 'wine' : ''}">${eur(v, 0)}</span></div>`)}</div></div></section>
${fix.length ? h`<section><h2>Deine Fixkosten im Jahr</h2><p class="hint">${eur(sum(fix, f => f.amount))} beim aktuellen Stand</p><div style="margin-top:10px">${(ui.allFix ? fix : fix.slice(0, 6)).map(f => thinBar(f.name, eur(f.amount), f.amount / fix[0].amount))}</div>${fix.length > 6 ? h`<button class="txt" data-act="allFix">${ui.allFix ? 'Weniger anzeigen' : `Alle ${fix.length} Posten anzeigen`}</button>` : ''}</section>` : ''}
${hab.top.length ? h`<section><h2>Teuerste Käufe ${y}</h2><ol style="margin-top:10px">${hab.top.map((t, i) => { const c = catOf(d, t); return h`<li class="row" style="padding:11px 0"><span style="width:22px;color:var(--mute)">${i + 1}</span><span class="grow any">${t.title}<span class="meta">${dot(c?.color)}${c ? c.name : 'Nicht einsortiert'}, ${monthName(ymOf(t.date))}</span></span><span class="b nw">${eur(t.amount)}</span></li>`; })}</ol></section>` : ''}`;
}

const columns = (list, gap) => { const max = Math.max(1, ...list.map(x => x.v)); let done = false; return h`<div class="cols" style="gap:${gap}px">${list.map(x => { const on = !done && x.v === max && x.v > 0; done ||= on; return h`<div class="${on ? 'on' : ''}">${x.t}<i style="height:${x.v / max * 104}px"></i>${x.n}</div>`; })}</div>`; };

function buying(d, ui) {
  const hab = habits(d, ui.year), n = hab.rated.length, total = sum(hab.week, w => w.amount), best = hab.week.reduce((a, w) => w.amount > a.amount ? w : a), m = month(d, base(d)), third = thirds(m), max = Math.max(1, ...third.map(t => t.amount));
  return h`<section class="card">${n ? h`<div style="display:flex;gap:20px"><div style="flex:1"><h2 class="lab">Volltreffer</h2><div class="big metal" style="font-size:52px">${Math.round(hab.count[0] / n * 100)}<small> %</small></div><div style="font-size:13px;color:var(--mute)">${hab.count[0]} oft verwendet</div></div><div style="flex:1"><h2 class="lab">Fehlkäufe</h2><div class="big wine" style="font-size:52px">${Math.round(hab.count[2] / n * 100)}<small> %</small></div><div style="font-size:13px;color:var(--mute)">${hab.count[2]} von ${n} bewerteten</div></div></div>` : h`<h2 class="lab">Volltreffer und Fehlkäufe</h2><p class="hint">Sobald du Käufe nach sechs Monaten bewertest, siehst du hier deine Quote.</p>`}</section>
${n ? h`<section><h2>So gut kaufst du ein</h2><div class="keyline">${[['Oft verwendet', '#0A1E3F'], ['Würde ich wieder kaufen', '#7088AE'], ['Fehlkauf', '#8A1734']].map(([t, c]) => h`<span><i class="sq" style="--c:${c}"></i>${t}</span>`)}</div><div style="margin-top:8px">${hab.rates.map(r => { const s = sum(r.n); return h`<div style="padding:10px 0"><div class="pair" style="font-size:15px"><span class="any">${r.cat.name}</span><span class="nw ${r.n[2] ? 'wine' : ''}" style="font-size:14px;color:var(--mute)">${r.n[2] ? `${Math.round(r.n[2] / s * 100)} % Fehlkäufe` : 'Kein Fehlkauf'}</span></div><div class="split" style="margin-top:7px;height:7px;border-radius:2px" aria-hidden="true">${[NAVY, '#7088AE', '#8A1734'].map((c, i) => r.n[i] ? h`<i style="width:${r.n[i] / s * 100}%;--c:${c}"></i>` : '')}</div></div>`; })}</div></section>` : ''}
${hab.use.length ? h`<section><h2>Kosten pro Nutzung</h2><div style="margin-top:8px">${hab.use.slice(0, 20).map(t => h`<div class="row" style="padding:11px 0"><span class="grow any">${t.title}<span class="small" style="display:block">${eur(t.amount)}, etwa ${t.uses}-mal</span></span><span class="b nw">${eur(Math.round(t.amount / t.uses))}</span></div>`)}</div></section>` : ''}
<section><h2>${total ? `${DAYS[best.day]}s gibst du am meisten aus` : 'Deine Wochentage'}</h2><p class="hint">${total ? `Variable Ausgaben ${ui.year}` : `${ui.year} gibt es noch keine Käufe.`}</p>${total ? columns(hab.week.map(w => ({ v: w.amount, t: `${Math.round(w.amount / total * 100)} %`, n: DAYS[w.day].slice(0, 2) })), 10) : ''}</section>
<section><h2>Dein Tempo im ${monthName(m.ym)}</h2><div style="margin-top:8px">${third.map(t => thinBar(`${t.a}. bis ${Math.min(t.b, m.days)}.`, eur(t.amount), t.amount / max))}</div></section>`;
}

function groceries(d, ui) {
  const y = ui.year, f = food(d, y), cur = y === lastYear(d), m = month(d, base(d)), bought = catSpent(m, 'food'), best = f.months.indexOf(Math.max(...f.months));
  return h`<section class="card"><h2 class="lab">${y} weggeworfen</h2>${bigEuro(f.total, 62)}<dl class="stats" style="margin-top:16px;padding-top:14px">${cur ? h`${stat(`Im ${monthName(m.ym)}`, eur(m.waste))}${stat(`Quote im ${monthName(m.ym)}`, bought ? pct(m.waste, bought, 1) : '–')}` : ''}${stat(`Lebensmittel ${y}`, eur(f.bought))}${stat(`Quote ${y}`, f.bought ? pct(f.total, f.bought, 1) : '–')}</dl></section>
<section><h2>${f.total ? `Im ${MONTHS[best]} landete am meisten im Müll` : 'Nichts weggeworfen'}</h2>${f.total ? h`<p class="hint">Verlust pro Monat in Euro</p>${columns(f.months.map((v, i) => ({ v, t: v ? Math.round(v / 100) : '', n: MONTHS[i][0] })), 5)}` : ''}</section>
<section>${f.waste.length ? h`<h2>Zuletzt weggeworfen</h2><div style="margin-top:8px">${[...f.waste].sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5).map(t => h`<a class="row" href="#/buchung/${t.id}"><span class="grow">${dayLong(t.date)}</span><span class="b">${eur(t.amount)}</span></a>`)}</div>` : ''}<button class="txt" data-act="wasteNew" style="min-height:48px">Weggeworfenes eintragen</button></section>`;
}

function analysis(d, ui) {
  const key = getApiKey(), a = d.analysis, busy = ui.busy === 'review', min = firstYear(d);
  return page('analyse', h`<header class="head"><h1>Analyse</h1><a class="txt" href="#/einstellungen">Einstellungen</a></header>`,
    h`<div style="padding:10px 22px 0">${tabs('anTab', [['fin', 'Finanzen'], ['buy', 'Kauf-Check'], ['food', 'Lebensmittel']], ui.anTab)}${min < lastYear(d) ? h`<div style="display:flex;justify-content:flex-end;margin-top:6px">${stepper('anYear', ui.year, min, lastYear(d))}</div>` : ''}</div>
<main class="gap">${ui.anTab === 'fin' ? finances(d, ui) : ui.anTab === 'buy' ? buying(d, ui) : groceries(d, ui)}
<section style="border-top:1px solid var(--line);padding-top:28px"><h2>Persönliche Auswertung</h2>
${a ? h`<div class="any" style="margin-top:10px;font-size:15px;line-height:23px;white-space:pre-line">${a.text}</div><div class="small" style="margin-top:8px">Von Haiku, ${dayLong(a.at)}</div>` : h`<p class="hint">Haiku liest deine Kennzahlen und Fehlkäufe und schreibt dir, was auffällt.</p>`}
${ui.error ? h`<p class="hint wine" role="alert" style="margin-top:12px">${ui.error}</p>` : ''}
${key ? h`<button class="main" style="margin-top:16px" data-act="review" ${ui.busy ? h`disabled` : ''}>${busy ? 'Haiku liest …' : a ? 'Neu auswerten lassen' : 'Von Haiku auswerten lassen'}</button><p class="small" style="margin-top:14px">Dafür gehen deine Summen, die teuersten Käufe und die Fehlkäufe an Anthropic.</p>` : h`<a class="main" style="margin-top:16px" href="#/einstellungen">API-Key eintragen</a>`}</section></main>`, 'analyse');
}

// ---------- Bewerten, Wunschliste, Abschluss ----------

function rating(d, ui) {
  const list = toRate(d), t = list.find(x => x.id === ui.rateId), next = nextRate(d), months = t ? Math.floor(dayDiff(t.date, today()) / 30.4) : 0;
  if (!t) return page('bewerten', sub('Alles bewertet', next ? `Der nächste Kauf ist im ${monthLong(ymOf(next))} fällig.` : 'Käufe mit „In 6 Monaten bewerten“ tauchen hier auf.'), h`<main class="fillcol"><div class="end"><a class="main" href="#/monat">Zu meinem Monat</a></div></main>`);
  return page('bewerten', h`<header class="head sub"><button class="back" data-act="back" aria-label="Zurück">${icon(LEFT)}</button></header>`,
    h`<main class="fillcol" data-key="${t.id}" style="padding:8px 22px 28px"><div class="lab">${`Gekauft am ${dayLong(t.date)} ${t.date.slice(0, 4)}, vor ${months} Monaten`}</div><h1 class="metal any" style="margin-top:6px;font-size:38px;width:fit-content;padding:0 4px 4px 0">${t.title}</h1><div class="b" style="margin-top:4px;font-size:17px">${eur(t.amount)}</div>
<h2 style="margin-top:38px">Hat es sich gelohnt?</h2><div role="group" aria-label="Bewertung" style="margin-top:8px">${RATES.map((r, i) => h`<button class="opt rate ${ui.rate === i && i === 2 ? 'wine' : ''}" data-act="rate" data-arg="${i}" aria-pressed="${String(ui.rate === i)}"><span class="ring ${i === 2 ? 'bad' : ''}"></span>${r}</button>`)}</div>
${ui.rate === 0 ? h`<label class="pair" style="margin-top:14px;min-height:52px;align-items:center"><span>Wie oft etwa benutzt?<span class="small" style="display:block;font-size:13px">${ui.uses ? `${eur(Math.round(t.amount / ui.uses))} pro Nutzung` : 'Eine grobe Schätzung genügt'}</span></span><input id="nutzung" data-in="uses" inputmode="numeric" autocomplete="off" value="${ui.uses || ''}" style="width:72px;text-align:right;font-size:19px;font-weight:500"></label>` : ''}
<div class="end"><button class="main" data-act="saveRate" ${ui.rate === null ? h`disabled` : ''}>Bewerten</button><button class="txt mute" style="width:100%;margin-top:6px;justify-content:center" data-act="skipRate">Später</button></div></main>`);
}

function wishlist(d, ui) {
  const e = parseEntry(ui.wish), ok = e.amount > 0 && !!e.rest, y = today().slice(0, 4), list = d.wishes.filter(w => !w.dropped).sort((a, b) => (a.wait - waited(a)) - (b.wait - waited(b))), gone = d.wishes.filter(w => w.dropped?.startsWith(y)), m = month(d, base(d));
  return page('wunschliste', sub('Wunschliste', 'Erst warten, dann entscheiden.'),
    h`<main style="padding-top:20px"><label class="vh" for="wunsch">Neuer Wunsch</label><input id="wunsch" data-in="wish" data-enter="addWish" autocomplete="off" enterkeyhint="done" placeholder="Betrag und Wunsch" value="${ui.wish}" style="height:46px;font-size:19px;letter-spacing:-.015em">
<div style="display:flex;gap:22px;font-size:14px">${[14, 30].map(w => h`<button class="pick" data-act="wait" data-arg="${w}" aria-pressed="${String(w === ui.wait)}">${w} Tage warten</button>`)}<button data-act="addWish" ${ok ? '' : h`disabled`} style="margin-left:auto;height:44px;font-weight:600">Merken</button></div>
<div style="margin-top:14px">${list.map(w => { const n = w.wait - waited(w), ready = n <= 0; return h`<div data-key="${w.id}" style="padding:16px 0 10px;border-top:1px solid var(--line)"><div class="pair b" style="font-size:17px;line-height:22px;letter-spacing:-.015em"><span class="any">${w.name}</span><span class="nw">${eur(w.amount)}</span></div><div class="track" style="margin-top:11px" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, waited(w)) / w.wait * 100)}%"></i></div><div style="margin-top:7px;font-size:13px;color:var(--mute)">${ready ? `Wartezeit vorbei. Nach dem Kauf bleiben ${eur(m.free - w.amount)} frei.` : n === 1 ? 'Noch 1 Tag' : `Noch ${n} von ${w.wait} Tagen`}</div><div style="display:flex;gap:22px">${ready ? h`<button class="txt" style="font-weight:600" data-act="buyWish" data-arg="${w.id}">Gekauft</button>` : ''}<a class="txt" href="#/wunsch/${w.id}">Ändern</a><button class="txt mute" data-act="dropWish" data-arg="${w.id}">Verwerfen</button></div></div>`; })}</div>
${gone.length ? h`<section class="card" style="margin-top:22px"><h2 class="lab">${y} verworfen und nicht ausgegeben</h2>${bigEuro(sum(gone, w => w.amount), 44)}<p class="any" style="margin-top:6px;font-size:13px;line-height:19px;color:var(--mute)">${gone.map(w => w.name).join(', ')}</p></section>` : ''}</main>`, 'monat');
}

function closing(d, ui) {
  const ym = ui.arg, m = month(d, ym), prev = month(d, addYm(ym, -1)), top = m.buys.reduce((a, t) => !a || t.amount > a.amount ? t : a, null), diff = m.spent - prev.spent;
  const over = d.cats.map(c => ({ c, s: catSpent(m, c.id), lim: limitAt(c, ym) })).filter(x => x.lim && x.s > x.lim);
  const line = (a, b, v, bad) => h`<div class="pair" style="padding:14px 0;border-top:1px solid var(--line)"><div class="any">${a}<div style="margin-top:2px;font-size:13px;line-height:18px;color:var(--mute)">${b}</div></div><div class="b nw ${bad ? 'wine' : ''}">${v}</div></div>`;
  return page('abschluss', sub(`Dein ${monthName(ym)}`, ym === addYm(thisMonth(), -1) ? 'So ist der letzte Monat ausgegangen.' : ym.slice(0, 4)),
    h`<main class="fillcol" style="padding:20px 22px 28px"><section class="card"><h2 class="lab">${m.saved < 0 ? 'Im Minus' : 'Gespart'}</h2>${bigEuro(m.saved, 72)}${splitBar([{ v: m.invest, c: NAVY }, { v: m.free, c: '#1D4ED8' }])}<dl class="pair" style="margin-top:12px">${stat('Investiert', eur(m.invest))}${stat(m.free < 0 ? 'Überzogen' : 'Übrig geblieben', eur(m.free))}</dl></section>
<dl class="stats three">${stat('Einnahmen', eur(m.income))}${stat('Fixkosten', eur(m.fix))}${stat('Variabel', eur(m.spent))}</dl>
${top ? line('Größter Kauf', top.title, eur(top.amount)) : ''}${prev.tx.length ? line(diff > 0 ? 'Mehr ausgegeben' : 'Weniger ausgegeben', `Im Vergleich zum ${monthName(prev.ym)}`, `${diff > 0 ? '+' : ''}${eur(diff)}`) : ''}${over.map(x => line(x.c.name, `${eur(x.s)} von ${eur(x.lim, x.lim % 100 ? 2 : 0)}`, `${eur(x.s - x.lim)} drüber`, true))}${m.waste ? line('Weggeworfen', 'Lebensmittel', eur(m.waste)) : ''}
<div class="end"><button class="main" data-act="closeMonth">Weiter zum ${monthName(thisMonth())}</button></div></main>`);
}

// ---------- Einstellungen und PIN ----------

function settings(d, ui) {
  const age = backupAge(d), imp = ui.importing, i = imp?.data;
  return page('einstellungen', sub('Einstellungen'), h`<main class="gap" style="gap:40px">
<section class="card" style="padding:20px"><h2>Sicherung</h2><p class="hint ${age >= 30 ? 'wine' : ''}">${d.lastBackup ? age === 0 ? 'Heute gesichert.' : `Letzte Sicherung vor ${age} ${age === 1 ? 'Tag' : 'Tagen'}.${age >= 30 ? ' Zeit für eine neue.' : ''}` : 'Noch nie gesichert. Deine Daten liegen nur auf diesem Handy.'}</p><button class="main" style="margin-top:18px" data-act="backup">Jetzt sichern</button>
<label class="txt" style="width:100%;margin-top:8px;justify-content:center;cursor:pointer;position:relative">Sicherung einspielen<input class="vh" type="file" id="datei" accept="application/json,.json" data-file="1" data-free="1"></label>
${ui.error ? h`<p class="hint wine" role="alert">${ui.error}</p>` : ''}
${imp ? h`<div style="margin-top:6px;padding-top:16px;border-top:1px solid var(--line)"><div class="b" style="font-size:15px">Sicherung vom ${dayLong(imp.at)} ${imp.at.slice(0, 4)}</div><div style="margin-top:10px;display:grid;gap:6px;font-size:14px">${[['Buchungen', i.tx.length], ['Fixkosten', sum(i.groups.filter(g => !g.end), g => g.items.filter(x => itemAt(x, base(i))).length)], ['Kategorien', i.cats.filter(c => !c.gone).length], ['Bewertungen', i.tx.filter(t => t.rate !== null).length]].map(([n, v]) => h`<div class="pair"><span style="color:var(--text)">${n}</span><span class="b">${v}</span></div>`)}</div><p class="wine" style="margin-top:12px;font-size:13px;line-height:19px">Deine jetzigen Daten (${d.tx.length} Buchungen) werden ersetzt.</p><div class="pair" style="margin-top:6px"><button class="txt mute" data-act="cancelImport">Abbrechen</button><button class="txt wine" style="font-weight:600" data-act="doImport">Daten ersetzen</button></div></div>` : ''}</section>
<section>${flip('remind', d.remind, h`<span>Erinnerung<small>Wenn die letzte Sicherung 30 Tage her ist</small></span>`, 'opt')}<button class="opt" data-act="csv"><span>Für Excel exportieren<small>Alle Buchungen als CSV-Datei</small></span></button></section>
<section><h2>PIN</h2><p class="hint">Die PIN schützt vor neugierigen Blicken, verschlüsselt aber nichts. Merk sie dir gut, sie lässt sich nicht zurücksetzen.</p><button class="opt" style="margin-top:6px" data-act="pinForm" aria-expanded="${String(!!ui.pinForm)}"><span>PIN ändern${getPin() === '1234' ? h`<small>Noch die Start-PIN 1234</small>` : ''}</span><span aria-hidden="true" style="letter-spacing:.2em;color:var(--mute)">••••</span></button>
${ui.pinForm ? h`<div style="padding:12px 0 4px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px">${[['pin-neu', 'Neue PIN'], ['pin-wdh', 'Wiederholen']].map(([id, n]) => h`<label class="f"><span style="margin:0">${n}</span><input id="${id}" type="password" inputmode="numeric" maxlength="4" autocomplete="off" data-in="pin" data-free="1" style="letter-spacing:.3em"></label>`)}</div><p class="hint" aria-live="polite">${ui.pinMsg || 'Vier Ziffern, zweimal gleich.'}</p>` : ''}</section>
<section><h2>Haiku</h2><p class="hint">Für Einsortieren und Auswertung. Ohne Key funktioniert alles andere weiter.</p><label class="f" style="display:block;margin-top:16px"><span>API-Key</span><input id="api-key" type="password" autocomplete="off" data-in="apiKey" data-free="1" value="${getApiKey()}" placeholder="Noch nicht eingetragen"></label><p style="margin-top:12px;font-size:13px;line-height:19px;color:var(--text)">Der Key liegt ungeschützt auf diesem Handy und ist nicht in der Sicherung enthalten. Nimm einen eigenen mit niedrigem Ausgabenlimit.</p></section></main>`, 'analyse');
}

const lock = ui => h`<div class="app" data-key="pin"><main class="pin"><div><h1>PIN eingeben</h1><div class="pins ${ui.wrong ? 'bad' : ''}" role="img" aria-label="${ui.pin.length} von 4 Ziffern eingegeben">${[0, 1, 2, 3].map(i => h`<i class="${i < ui.pin.length ? 'on' : ''}"></i>`)}</div><p class="hint ${ui.wrong ? 'wine' : ''}" aria-live="polite" style="margin-top:20px;min-height:20px">${ui.wrong ? 'Das war nicht die richtige PIN.' : getPin() === '1234' ? 'Die Start-PIN ist 1234.' : ''}</p></div>
<div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(n => h`<button data-act="key" data-arg="${n}">${n}</button>`)}<span></span><button data-act="key" data-arg="0">0</button><button class="del" data-act="key" data-arg="del">Löschen</button></div></main></div>`;

const PAGES = { monat: home, einsortieren: sorting, fixkosten: (d, ui) => costs(d, ui, 'fixkosten'), budgets: (d, ui) => costs(d, ui, 'budgets'), archiv: archive, analyse: analysis, bewerten: rating, wunschliste: wishlist, abschluss: closing, einstellungen: settings };
export const SHEETS = { eintragen: entrySheet, buchung: entrySheet, sparen: savingSheet, posten: formSheet, kategorie: formSheet, budget: formSheet, wunsch: formSheet, loeschen: deleteSheet };
export const isPage = name => name in PAGES || name in SHEETS;

export const pageView = (d, ui) => ui.locked ? lock(ui) : PAGES[ui.base](d, ui);
export const layerView = (d, ui) => !ui.locked && SHEETS[ui.route] ? SHEETS[ui.route](d, ui) : '';
export const toastView = ui => ui.toast && !ui.locked ? h`<div><span class="any">${ui.toast.text}</span>${ui.toast.undo ? h`<button data-act="undo">Rückgängig</button>` : ''}</div>` : '';
