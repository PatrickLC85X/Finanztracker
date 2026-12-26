import { change, CAT_ARTS, ARTS, INCOME, RATES, firstMonth, firstYear, itemAt, open, parseEntry, real, toRate } from './calc.js';
import * as haiku from './haiku.js';
import * as store from './store.js';
import { addYm, cents, eur, thisMonth, today, uid, ymOf } from './util.js';
import { SHEETS, draftEntry, isPage, layerView, pageView, toastView } from './views.js';

let data, dayShown = today(), hiddenAt = 0, toastTimer;
const $ = id => document.getElementById(id);
const ui = {
  locked: true, pin: '', wrong: false, route: 'monat', base: 'monat', arg: '', month: thisMonth(), day: null, all: false, toast: null, error: '', busy: '',
  draft: null, sorted: [], sortOpen: null, group: null, item: null, naming: null, cat: null, kind: 'spiel', archYear: +today().slice(0, 4), query: '',
  anTab: 'fin', year: +today().slice(0, 4), pick: null, allFix: false, rateId: null, rate: null, uses: 0, wish: '', wait: 30, importing: null, pinForm: false, pinMsg: ''
};

// ---------- Anzeige: vorhandene Elemente werden angepasst statt ersetzt, damit Eingaben und Regler nicht abreißen ----------

const alike = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && a.id === b.id && a.dataset?.key === b.dataset?.key;
function patch(from, to) {
  if (from.nodeType !== 1) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
  for (const { name } of [...from.attributes]) if (!to.hasAttribute(name)) from.removeAttribute(name);
  for (const { name, value } of to.attributes) if (from.getAttribute(name) !== value) from.setAttribute(name, value);
  if (from.nodeName === 'INPUT' && !from.dataset.free && from !== document.activeElement && from.value !== to.value) from.value = to.value;
  children(from, to);
  if (from.nodeName === 'SELECT' && from.value !== from.dataset.value) from.value = from.dataset.value;
}
function children(from, to) {
  const next = [...to.childNodes];
  next.forEach((n, i) => {
    let old = from.childNodes[i];
    if (old && !alike(old, n)) {
      const later = [...from.childNodes].slice(i + 1).find(x => x.dataset?.key && alike(x, n));
      if (later) { from.insertBefore(later, old); old = later; } else { from.insertBefore(n, old); return; }
    }
    if (old) patch(old, n); else from.append(n);
  });
  while (from.childNodes.length > next.length) from.lastChild.remove();
}
function mount(el, view) {
  const t = document.createElement('template');
  t.innerHTML = String(view);
  children(el, t.content);
}
function render() {
  const before = $('page').firstElementChild?.dataset.key;
  mount($('page'), pageView(data, ui));
  mount($('layer'), layerView(data, ui));
  mount($('toast'), toastView(ui));
  const sheet = !ui.locked && ui.route in SHEETS;
  document.body.classList.toggle('locked', sheet);
  $('page').inert = sheet;
  // Ohne untere Leiste sitzen dort die Hauptknöpfe, dann erscheint der Hinweis oben.
  $('toast').className = sheet || !$('page').querySelector('.nav') ? 'top' : '';
  if ($('page').firstElementChild.dataset.key !== before) scrollTo(0, 0);
}

// ---------- Daten ----------

function toast(text, undo = null) {
  clearTimeout(toastTimer);
  ui.toast = { text, undo };
  toastTimer = setTimeout(() => { ui.toast = null; render(); }, 6000);
}
/** Ändert die Daten und speichert. Mit undoText erscheint „Rückgängig“. */
function commit(fn, undoText) {
  const before = JSON.stringify(data);
  fn();
  try { store.save(data); } catch {
    data = JSON.parse(before);
    toast('Speichern hat nicht geklappt. Der Speicher ist voll oder gesperrt.');
    render();
    return false;
  }
  if (undoText) toast(undoText, before);
  else if (ui.toast?.undo) ui.toast = null;
  render();
  return true;
}

// ---------- Navigation ----------

function go(path, replace) {
  const state = { i: (history.state?.i ?? 0) + (replace ? 0 : 1) };
  history[replace ? 'replaceState' : 'pushState'](state, '', '#/' + path);
  arrive();
}
function back() {
  if (history.state?.i > 0) history.back(); else go('monat', true);
}
const newDraft = mode => ({ id: null, mode, text: '', date: today(), open: false });
function arrive() {
  let [name, arg = ''] = location.hash.replace(/^#\/?/, '').split('/');
  if (!isPage(name) || (name === 'abschluss' && !(/^\d{4}-\d\d$/.test(arg) && arg >= data.start && arg < thisMonth())) || (name === 'buchung' && !real(data).some(t => t.id === arg))) { name = 'monat'; arg = ''; history.replaceState(history.state, '', '#/monat'); }
  Object.assign(ui, { route: name, arg, error: '', day: null });
  if (!(name in SHEETS)) ui.base = name;
  if (name === 'eintragen') { ui.draft = newDraft(ui.nextMode ?? 'buy'); ui.nextMode = null; }
  if (name === 'buchung') { const t = data.tx.find(x => x.id === arg); ui.draft = { id: t.id, mode: t.type, text: `${eur(t.amount)} ${t.type === 'waste' ? '' : t.title}`.trim(), date: t.date, cat: t.cat, art: t.art, kind: t.kind, later: t.later, open: false }; }
  if (name === 'einsortieren') { ui.sorted = []; ui.sortOpen = open(data)[0]?.id ?? null; }
  if (name === 'bewerten') nextRating();
  if (name === 'einstellungen') Object.assign(ui, { importing: null, pinForm: false, pinMsg: '' });
  render();
  if (name === 'eintragen' && !ui.locked) $('eingabe').focus();
}
function nextRating(skip) {
  const list = toRate(data), other = list.filter(t => t.id !== skip), from = other.length ? other : list;
  Object.assign(ui, { rateId: from[Math.floor(Math.random() * from.length)]?.id ?? null, rate: null, uses: 0 });
}
/** Nach dem Entsperren: am Monatsanfang zuerst den Abschluss zeigen. */
function enter() {
  const last = addYm(thisMonth(), -1);
  if (data.closed < last && last >= data.start) go(`abschluss/${last}`, true); else arrive();
}

// ---------- Aktionen ----------

const ym = () => thisMonth(), group = () => data.groups.find(g => g.id === ui.group), item = () => group().items.find(i => i.id === ui.item);
const setItem = (patch, id) => commit(() => change(item().vers, ym(), patch), id);
const cat = id => data.cats.find(c => c.id === id), tx = id => data.tx.find(t => t.id === id);

function download(name, type, text) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(a, { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function withHaiku(name, job) {
  Object.assign(ui, { busy: name, error: '' });
  render();
  const route = ui.route;
  try { await job(); } catch (e) { if (ui.route === route) ui.error = e.message; }
  ui.busy = '';
  render();
}

const act = {
  back,
  month: n => { ui.month = addYm(ui.month, +n); if (ui.month > ym()) ui.month = ym(); if (ui.month < firstMonth(data)) ui.month = firstMonth(data); Object.assign(ui, { all: false, day: null }); render(); },
  all: () => { ui.all = !ui.all; render(); },
  undo: () => {
    const before = ui.toast?.undo;
    if (before && commit(() => { data = JSON.parse(before); })) { ui.toast = null; Object.assign(ui, { item: null, naming: null, cat: null }); if (ui.route === 'bewerten') nextRating(); render(); }
  },

  mode: m => { if (ui.draft.id) return; ui.draft = { ...newDraft(m), text: ui.draft.text, date: ui.draft.date }; render(); $('eingabe').focus(); },
  kinds: () => { ui.draft.open = !ui.draft.open; render(); },
  kind: id => { const f = ui.draft; if (f.mode === 'in') f.kind = id; else { f.cat = id || null; if (!f.id) f.later = undefined; if (!(CAT_ARTS[id] ?? []).includes(f.art)) f.art = f.art === undefined && !f.id ? undefined : null; } f.open = false; render(); },
  draftArt: arg => { const art = arg.split('|')[1] || null; ui.draft.cat = draftEntry(data, ui).cat; ui.draft.art = art; render(); },
  draftLater: () => { ui.draft.later = !draftEntry(data, ui).later; render(); },
  saveEntry: () => {
    const e = draftEntry(data, ui), f = ui.draft;
    if (!e.amount || !e.title) return;
    const ok = commit(() => {
      if (f.id) Object.assign(tx(f.id), e); else data.tx.push({ id: uid(), ...e, rate: null, uses: 0 });
    });
    if (!ok) return;
    if (!f.id) ui.month = ymOf(e.date);
    if (!f.id) toast(e.type === 'waste' ? 'Weggeworfenes gemerkt' : 'Eingetragen');
    back();
  },
  delEntry: () => { const id = ui.draft.id; ui.route = ui.base; if (commit(() => { data.tx = data.tx.filter(t => t.id !== id); }, 'Buchung gelöscht')) back(); },
  wasteNew: () => { ui.nextMode = 'waste'; go('eintragen'); },

  sortOpen: id => { ui.sortOpen = ui.sortOpen === id ? null : id; render(); },
  sort: arg => { const [id, c] = arg.split('|'); if (!ui.sorted.includes(id)) ui.sorted.push(id); const now = open(data).filter(t => t.id !== id); ui.sortOpen = now[0]?.id ?? null; commit(() => Object.assign(tx(id), { cat: c, art: tx(id).cat === c ? tx(id).art : null })); },
  sortArt: arg => { const [id, a] = arg.split('|'); commit(() => { tx(id).art = a || null; }); },
  autoSort: () => withHaiku('sort', async () => {
    const found = await haiku.sort(store.getApiKey(), data.cats, open(data));
    // Nur zuordnen, was inzwischen noch offen ist.
    const fits = found.filter(r => tx(r.id) && !tx(r.id).cat && cat(r.cat) && !cat(r.cat).gone);
    ui.sorted.push(...fits.map(r => r.id).filter(id => !ui.sorted.includes(id)));
    ui.sortOpen = null;
    if (fits.length) commit(() => fits.forEach(r => Object.assign(tx(r.id), { cat: r.cat, art: r.art })), fits.length === 1 ? '1 Kauf einsortiert' : `${fits.length} Käufe einsortiert`);
    else throw new Error('Haiku war sich bei keinem Kauf sicher. Ordne sie bitte von Hand zu.');
  }),

  costTab: t => go(t, true),
  group: id => { Object.assign(ui, { group: ui.group === id ? null : id, item: null, naming: null }); render(); },
  item: id => { ui.item = ui.item === id ? null : id; render(); },
  itEvery: n => setItem({ every: +n }),
  itSpread: () => setItem({ spread: !itemAt(item(), ym()).spread }),
  itPause: () => setItem({ paused: !itemAt(item(), ym()).paused }),
  itDel: () => { const it = item(); ui.item = null; commit(() => { it.end = ym(); }, 'Posten gelöscht'); },
  itAdd: () => { const it = store.newItem(''); commit(() => { group().items.push(it); ui.item = it.id; }); $('n' + it.id)?.focus(); },
  grAdd: () => { const id = uid(); commit(() => { data.groups.push({ id, name: '', end: null, items: [] }); Object.assign(ui, { group: id, naming: id, item: null }); }); $('g' + id)?.focus(); },
  grRename: () => { ui.naming = ui.naming === ui.group ? null : ui.group; render(); $('g' + ui.naming)?.focus(); },
  grDel: () => { const g = group(); Object.assign(ui, { group: null, item: null, naming: null }); commit(() => { g.end = ym(); g.items.forEach(i => { i.end ??= ym(); }); }, 'Hauptkategorie gelöscht'); },

  cat: id => { ui.cat = ui.cat === id ? null : id; render(); },
  color: arg => { const [id, c] = arg.split('|'); commit(() => { cat(id).color = c; }); },
  catDel: id => { ui.cat = null; commit(() => { cat(id).gone = true; change(cat(id).limits, ym(), { amount: 0 }); }, 'Kategorie gelöscht'); },
  catAdd: () => { const id = 'c' + uid(), used = data.cats.filter(c => !c.gone).map(c => c.color); commit(() => { data.cats.push({ id, name: '', color: (store.COLORS.find(c => !used.includes(c[1])) ?? store.COLORS[7])[1], gone: false, limits: [{ from: ym(), amount: 0 }] }); ui.cat = id; }); $('c' + id)?.focus(); },

  archYear: n => { ui.archYear = Math.min(+today().slice(0, 4), Math.max(firstYear(data), ui.archYear + +n)); render(); },
  kindTab: k => { ui.kind = k; render(); },
  anTab: t => { ui.anTab = t; render(); },
  anYear: n => { ui.year = Math.min(+today().slice(0, 4), Math.max(firstYear(data), ui.year + +n)); ui.pick = null; render(); },
  pick: i => { ui.pick = +i; render(); },
  allFix: () => { ui.allFix = !ui.allFix; render(); },
  review: () => withHaiku('review', async () => { const text = await haiku.review(store.getApiKey(), data); commit(() => { data.analysis = { at: today(), text }; }); }),

  rate: i => { ui.rate = +i; render(); },
  saveRate: () => {
    const t = tx(ui.rateId);
    if (!t || ui.rate === null) return;
    commit(() => { if (t.demo) data.tx = data.tx.filter(x => x !== t); else Object.assign(t, { rate: ui.rate, uses: ui.rate === 0 ? ui.uses : 0 }); }, 'Bewertet');
    nextRating(); render(); scrollTo(0, 0);
  },
  skipRate: () => { if (toRate(data).length < 2) return back(); nextRating(ui.rateId); render(); scrollTo(0, 0); },

  wait: n => { ui.wait = +n; render(); },
  addWish: () => {
    const e = parseEntry(ui.wish);
    if (!e.amount || !e.rest) return;
    if (commit(() => data.wishes.push({ id: uid(), name: e.rest, amount: e.amount, wait: ui.wait, added: today(), dropped: null }))) { ui.wish = ''; $('wunsch').value = ''; render(); }
  },
  buyWish: id => { const w = data.wishes.find(x => x.id === id); commit(() => { data.wishes = data.wishes.filter(x => x !== w); data.tx.push({ id: uid(), type: 'buy', date: today(), title: w.name, amount: w.amount, cat: null, art: null, kind: null, later: true, rate: null, uses: 0 }); }, 'Als Kauf eingetragen'); },
  dropWish: id => commit(() => { data.wishes.find(x => x.id === id).dropped = today(); }, 'Verworfen'),
  closeMonth: () => { commit(() => { data.closed = addYm(ym(), -1); }); ui.month = ym(); go('monat', true); },

  backup: () => {
    const before = data.lastBackup;
    if (!commit(() => { data.lastBackup = today(); })) return;
    try { download(`finanztracker-${today()}.json`, 'application/json', JSON.stringify({ app: 'finanztracker', exported: today(), data }, null, 1)); toast('Sicherung in deinen Downloads'); render(); }
    catch { commit(() => { data.lastBackup = before; }); toast('Die Sicherung konnte nicht gespeichert werden.'); render(); }
  },
  cancelImport: () => { ui.importing = null; render(); },
  doImport: () => { const next = ui.importing.data; ui.importing = null; if (commit(() => { data = next; }, 'Sicherung eingespielt')) { Object.assign(ui, { month: ym(), group: null, item: null, cat: null }); render(); } },
  remind: () => commit(() => { data.remind = !data.remind; }),
  csv: () => {
    const safe = s => `"${(/^[=+\-@\t]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`, name = { buy: 'Ausgabe', in: 'Einnahme', waste: 'Weggeworfen' };
    const rows = [...real(data)].sort((a, b) => a.date < b.date ? -1 : 1).map(t => [t.date.split('-').reverse().join('.'), name[t.type], safe(t.title), safe(t.type === 'in' ? (INCOME.find(k => k[0] === t.kind) ?? INCOME[3])[1] : cat(t.cat)?.name ?? ''), ARTS.find(a => a[0] === t.art)?.[2] ?? '', (t.amount / 100).toFixed(2).replace('.', ','), t.rate === null ? '' : safe(RATES[t.rate])].join(';'));
    download(`finanztracker-${today()}.csv`, 'text/csv;charset=utf-8', '\uFEFF' + ['Datum;Typ;Titel;Kategorie;Archiv;Betrag;Bewertung', ...rows].join('\r\n'));
    toast('CSV-Datei in deinen Downloads'); render();
  },
  pinForm: () => { ui.pinForm = !ui.pinForm; ui.pinMsg = ''; render(); $('pin-neu')?.focus(); },
  key: k => {
    ui.wrong = false;
    ui.pin = k === 'del' ? ui.pin.slice(0, -1) : (ui.pin + k).slice(0, 4);
    if (ui.pin.length === 4) { const ok = ui.pin === store.getPin(); ui.pin = ''; if (ok) { ui.locked = false; return enter(); } ui.wrong = true; }
    render();
  }
};

const type = {
  draft: v => { const f = ui.draft; f.text = v; render(); },
  draftDate: v => { if (v && v <= today()) ui.draft.date = v; render(); },
  account: v => commit(() => { data.account = cents(v); }),
  invest: v => commit(() => { data.invest[ui.month] = cents(v); }),
  salary: v => commit(() => change(data.salary, ym(), { amount: cents(v) })),
  itName: v => setItem({ name: v }),
  itAmount: v => setItem({ amount: cents(v) }),
  itStart: v => setItem({ start: +v }),
  grName: v => commit(() => { group().name = v; }),
  limit: (v, id) => commit(() => change(cat(id).limits, ym(), { amount: cents(v) })),
  slide: (v, id) => commit(() => change(cat(id).limits, ym(), { amount: +v * 100 })),
  catName: (v, id) => commit(() => { cat(id).name = v; }),
  query: v => { ui.query = v; render(); },
  uses: v => { ui.uses = Math.min(parseInt(v, 10) || 0, 99999); render(); },
  wish: v => { ui.wish = v; render(); },
  apiKey: v => { try { store.setApiKey(v.trim()); } catch { toast('Der Key konnte nicht gespeichert werden.'); render(); } },
  pin: () => {
    const a = $('pin-neu').value, b = $('pin-wdh').value;
    ui.pinMsg = b.length < 4 ? '' : !/^\d{4}$/.test(a) ? 'Nimm genau vier Ziffern.' : a !== b ? 'Die beiden PINs sind verschieden.' : '';
    if (/^\d{4}$/.test(a) && a === b) { try { store.setPin(a); ui.pinForm = false; toast('PIN geändert'); } catch { ui.pinMsg = 'Die PIN konnte nicht gespeichert werden.'; } }
    render();
  }
};

// ---------- Ereignisse ----------

document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]');
  if (a) { e.preventDefault(); const to = a.getAttribute('href').slice(2); if (to !== location.hash.slice(2)) go(to); return; }
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) act[b.dataset.act](b.dataset.arg);
});
document.addEventListener('input', e => { const el = e.target; if (el.dataset.in) type[el.dataset.in](el.value, el.dataset.arg); });
document.addEventListener('focusout', () => setTimeout(() => { if (!ui.locked) render(); }));
document.addEventListener('keydown', e => {
  if (ui.locked) { if (/^\d$/.test(e.key)) act.key(e.key); else if (e.key === 'Backspace') act.key('del'); return; }
  if (e.key === 'Enter' && e.target.dataset?.enter && !e.isComposing) { e.preventDefault(); act[e.target.dataset.enter](); }
  else if (e.key === 'Escape' && ui.route in SHEETS) back();
});
document.addEventListener('change', async e => {
  if (!e.target.dataset.file) return;
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  Object.assign(ui, { importing: null, error: '' });
  try {
    const raw = JSON.parse(await file.text());
    ui.importing = { data: store.normalize(raw.data), at: /^\d{4}-\d\d-\d\d$/.test(raw.exported) ? raw.exported : raw.data.since };
  } catch { ui.error = 'Das ist keine lesbare Sicherung dieser App. Deine Daten sind unverändert.'; }
  render();
});
const scrub = e => {
  const el = e.target.closest?.('[data-scrub]');
  if (!el) { if (ui.day != null) { ui.day = null; render(); } return; }
  const box = el.getBoundingClientRect(), days = +el.dataset.scrub;
  ui.day = Math.max(1, Math.min(+el.dataset.end, Math.round((e.clientX - box.left) / box.width * (days - 1)) + 1));
  render();
};
document.addEventListener('pointerdown', scrub);
document.addEventListener('pointermove', scrub);
// Solange die Handytastatur offen ist, macht die untere Leiste Platz.
let tall = innerHeight, wide = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== wide) { wide = innerWidth; tall = 0; }
  tall = Math.max(tall, innerHeight);
  document.body.classList.toggle('kb', innerHeight < tall * .78 && document.activeElement?.nodeName === 'INPUT');
});
addEventListener('popstate', arrive);
addEventListener('storage', e => { if (store.isDataKey(e.key) && e.newValue) { try { data = store.normalize(JSON.parse(e.newValue)); render(); } catch { /* andere Version der App ist offen */ } } });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (Date.now() - hiddenAt > 5 * 60000) Object.assign(ui, { locked: true, pin: '', wrong: false });
  if (dayShown !== today()) { if (ui.month === ymOf(dayShown)) ui.month = ym(); if (ui.draft?.date === dayShown && !ui.draft.id) ui.draft.date = today(); if (ui.year === +dayShown.slice(0, 4)) ui.year = +today().slice(0, 4); dayShown = today(); }
  render();
});

// ---------- Start ----------

try {
  data = store.load();
  history.replaceState({ i: 0 }, '', location.hash || '#/monat');
  render();
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
} catch (e) {
  // Nichts überschreiben: die gespeicherten Daten bleiben liegen.
  $('page').textContent = `Die gespeicherten Daten lassen sich nicht lesen. Es wurde nichts verändert. (${e.message})`;
}
