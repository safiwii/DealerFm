(() => {
'use strict';
const W = window.DealerWorld, mount = document.getElementById('mount-alliance');
if (!W || !mount || window.DealerAlliance) return;
const items = W.data.alliances || [], KEY = 'dealer_alliance_lit_v1', room = document.getElementById('room-alliance');
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const add = (p, ...c) => { p.append(...c); return p; };
const sv = (tag, attrs, text) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text) n.textContent = text; return n; };
const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
let lit = new Set(), filter = 'all', mode = 'sky', hits = items;
try { lit = new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch {}
const nodes = new Map(items.map(i => [i.id, []]));
const houses = items.filter(i => i.type === 'house'), projects = items.filter(i => i.type === 'project');
const hay = i => [i.name, i.index, i.index.replace('·', ''), i.kanji, ...i.tags, i.verdict, i.status,
  i.type === 'house' ? 'дом дома house' : 'проект проекты project'].join('\n').toLowerCase();

function release() { input.blur(); try { window.getSelection()?.removeAllRanges(); } catch {} }
function item(i, cls) {
  const b = btn('al-item ' + cls, null, () => select(i, b));
  b.setAttribute('aria-label', `${i.index} · ${i.name}`);
  for (const k of ['accent', 'secondary', 'ink', 'bg']) b.style.setProperty('--' + k, i.palette[k]);
  b.classList.toggle('is-lit', lit.has(i.id));
  nodes.get(i.id).push(b);
  return b;
}
function chochin(i) {
  const s = sv('svg', { viewBox: '0 0 72 92', class: 'chochin', 'aria-hidden': 'true' });
  const g = sv('radialGradient', { id: 'al-g-' + i.id });
  for (const [o, c, a] of [[0, i.palette.accent, .62], [.55, i.palette.secondary, .34], [1, i.palette.bg, .2]])
    g.append(sv('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }));
  const body = 'M19 10C-3 24-3 68 19 82H53C75 68 75 24 53 10Z';
  add(s, add(sv('defs'), g), sv('path', { d: body, fill: i.palette.bg }), sv('path', { d: body, fill: `url(#al-g-${i.id})`, class: 'al-paper' }));
  [[10, 20], [5, 33], [3, 46], [5, 59], [10, 72]].forEach(([x, y]) => s.append(
    sv('path', { d: `M${x} ${y}Q36 ${y + 6} ${72 - x} ${y}`, class: 'al-rib' }),
    sv('path', { d: `M${x} ${y + 1.4}Q36 ${y + 7.4} ${72 - x} ${y + 1.4}`, class: 'al-glint' })));
  add(s, sv('rect', { x: 18, y: 3, width: 36, height: 8, class: 'al-cap' }), sv('rect', { x: 18, y: 81, width: 36, height: 8, class: 'al-cap' }),
    sv('text', { x: 36, y: 56, class: 'al-kanji' }, i.kanji));
  return s;
}
function lantern(i) {
  const k = i.sky, b = item(i, 'lantern-slot d' + k.depth);
  Object.entries({ x: k.x + '%', dur: k.duration + 's', del: k.delay + 's' }).forEach(([n, v]) => b.style.setProperty('--' + n, v));
  const tag = add(el('span', 'lantern-ribbon'), el('small', '', i.index), el('b', '', i.name), el('i', 'al-spark'));
  return add(b, add(el('span', 'lantern-sway'), chochin(i), tag));
}
function beacon(i) {
  const b = item(i, 'project-beacon ' + i.id);
  return add(b, add(el('span', 'al-meta'), el('span', '', i.index), el('span', 'al-live', '● LIVE'), el('span', 'al-mark', i.kanji)),
    el('strong', '', i.name), add(el('span', 'al-meta'), el('span', '', i.tags.filter(t => t !== 'LIVE').join(' · ')), el('i', 'al-spark')));
}
function line(i) {
  return add(item(i, 'al-row'), el('span', 'al-no', i.index), el('i', 'al-bar'), el('span', 'al-k', i.kanji), el('strong', '', i.name),
    el('span', 'al-tags', i.tags[0]), el('span', 'al-st', i.status === 'live' ? '● LIVE' : 'ALLY'), el('i', 'al-spark'), el('span', '', '→'));
}

const top = el('div', 'al-top'), count = el('span', 'al-count'), modes = el('span', 'al-tabs'), filters = el('div', 'al-tabs al-filters');
count.setAttribute('aria-live', 'polite');
const tabs = (box, list, set) => list.forEach(([key, label], n) => {
  const b = btn('', label, () => { release(); set(key); [...box.children].forEach(c => c.setAttribute('aria-pressed', c === b)); apply(); });
  b.setAttribute('aria-pressed', n === 0); box.append(b);
});
tabs(modes, [['sky', 'НЕБО'], ['index', 'ИНДЕКС']], k => { mode = k; });
const pad = n => String(n).padStart(2, '0');
tabs(filters, [['all', `ВСЕ ${items.length}`], ['house', `ДОМА ${houses.length}`], ['project', `ПРОЕКТЫ ${pad(projects.length)}`]], k => { filter = k; });
const input = el('input'), mirror = el('span', 'al-mirror'), ice = el('i', 'al-ice');
Object.entries({ type: 'text', placeholder: 'ПОИСК: ДОМ, КАНДЗИ, ВАЙБ...', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search', 'aria-label': 'Поиск союза' })
  .forEach(([k, v]) => input.setAttribute(k, v));
const reset = () => { input.value = ''; release(); apply(); };
const clear = btn('al-clear', '×', reset); clear.setAttribute('aria-label', 'Очистить поиск');
add(top, add(el('div', 'al-status'), el('span', '', `${houses.length} ДОМОВ · ${pad(projects.length)} ПРОЕКТА`), add(el('span'), count, modes)),
  add(el('div', 'al-search'), input, mirror, ice, clear), filters);

const sky = el('div', 'al-sky'), pier = el('div', 'al-pier'), index = el('div', 'al-index'), empty = el('div', 'al-empty');
sky.append(el('div', 'al-sign', '灯籠港 · НОЧНАЯ ГАВАНЬ'));
for (let n = 0; n < 16; n++) { const e = el('i', 'al-ember'); e.style.cssText = `left:${(n * 37 + 7) % 96}%;top:${(n * 23) % 100}%;animation-duration:${16 + n}s;animation-delay:-${n * 3}s`; sky.append(e); }
for (let r = 1; r <= 7; r++) sky.append(add(el('div', 'al-rowsky'), ...houses.filter(i => i.sky.row === r).map(lantern)));
const lounge = btn('al-next', '04 // LOUNGE · 02:14 НОЧЬ →'); lounge.dataset.goRoom = 'lounge';
add(pier, el('div', 'al-horizon', '水辺 · ПРИЧАЛ ПРОЕКТОВ (02 · LIVE)'), add(el('div', 'al-docks'), ...projects.map(beacon)), el('div', 'al-water'));
const groups = [[`ДОМА · ${houses.length}`, houses], [`ПРОЕКТЫ · ${pad(projects.length)}`, projects]].map(([t, list]) => {
  const g = add(el('section'), el('h3', '', t), ...list.map(line)); index.append(g); return [g, list];
});
add(empty, el('div', '', 'ТИШИНА В ГАВАНИ · СОВПАДЕНИЙ НЕТ'), btn('', 'СБРОСИТЬ ПОИСК', reset));
empty.setAttribute('aria-live', 'polite');
mount.replaceChildren(top, add(el('div', 'al-wrap'), sky, pier, index, lounge), empty);

function updateCounter() {
  const n = items.filter(i => lit.has(i.id)).length;
  count.textContent = `${pad(n)} / ${items.length}`; count.classList.toggle('is-full', n === items.length);
}
function apply() {
  const q = input.value.trim().toLowerCase();
  hits = items.filter(i => (filter === 'all' || i.type === filter) && hay(i).includes(q));
  items.forEach(i => nodes.get(i.id).forEach(n => {
    const ok = hits.includes(i);
    n.classList.toggle('is-match', !!q && ok); n.classList.toggle('is-dimmed', !!q && !ok);
    n.classList.toggle('is-solo', !!q && ok && hits.length === 1);
    if (n.classList.contains('al-row')) n.hidden = !ok;
  }));
  sky.hidden = mode !== 'sky' || filter === 'project'; pier.hidden = mode !== 'sky' || filter === 'house'; index.hidden = mode !== 'index';
  groups.forEach(([g, list]) => { g.hidden = !list.some(i => hits.includes(i)); });
  empty.hidden = !!hits.length; clear.hidden = !input.value;
  mirror.textContent = input.value; ice.style.width = input.value ? mirror.offsetWidth + 'px' : '0';
}
function markLit(id) {
  if (!nodes.has(id)) return;
  lit.add(id); try { localStorage.setItem(KEY, JSON.stringify([...lit])); } catch {}
  nodes.get(id).forEach(n => n.classList.add('is-lit')); updateCounter();
}
function select(i, trigger) {
  release(); window.Telegram?.WebApp?.HapticFeedback?.selectionChanged?.(); markLit(i.id);
  if (api.onOpenItem) api.onOpenItem(i, trigger); else W.toast(`${i.index} · ${i.name} · КАРТОЧКА НА ШАГЕ 2`);
}
input.addEventListener('input', apply);
input.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  release();
  if (hits.length === 1) nodes.get(hits[0].id)[mode === 'sky' ? 0 : 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
});
const vis = () => room.classList.toggle('is-paused', document.hidden);
W.onRoomEnter('alliance', () => { document.addEventListener('visibilitychange', vis); vis(); apply(); });
W.onRoomLeave('alliance', () => { document.removeEventListener('visibilitychange', vis); release(); });
document.fonts?.ready.then(apply);
const api = window.DealerAlliance = { version: 1, getItems: () => items, getLitIds: () => [...lit], isLit: id => lit.has(id), markLit, updateCounter,
  getFilter: () => filter, getMode: () => mode, refresh: apply, onOpenItem: null,
  safeExternalUrl: u => u === '#' || /^https?:\/\//i.test(u) ? u : '#' };
updateCounter(); apply();
})();
