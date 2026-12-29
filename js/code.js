/* DEALER FAMILY · 02 // CODE · «Кодекс за дверью» */
(() => {
'use strict';
const W = window.DealerWorld, mount = document.getElementById('mount-code');
const rules = W && W.data && W.data.rules;
if (!mount || !Array.isArray(rules) || !rules.length || mount.querySelector('.code-root')) return;

const scroller = mount.closest('.room-scroll');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const edition = (W.data.rooms && W.data.rooms.code && W.data.rooms.code.edition) || '05.08.2025';
const ACCEPT_KEY = 'dealer_code_accepted_v1', TIME = /^([01]\d|2[0-3]):[0-5]\d$/, ARC = 339.29;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const svg = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k])); return n; };
const button = (cls, text) => { const b = el('button', cls, text); b.type = 'button'; return b; };
const inRoom = () => W.getCurrentRoom() === 'code';
const sfx = name => W.audio.playSfx(name); // движок сам молчит при mute и до разблокировки
const tap = () => { if (!W.audio.isMuted) W.utils.triggerHaptic(10); };
function notify() {
  if (W.audio.isMuted) return;
  try {
    const app = window.Telegram && window.Telegram.WebApp;
    if (app && app.HapticFeedback && app.platform !== 'unknown') app.HapticFeedback.notificationOccurred('success');
    else W.utils.triggerHaptic([15, 30, 20]);
  } catch (e) { /* без вибрации */ }
}
const timers = new Set();
const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };

/* ---------- вода ---------- */
const canvas = el('canvas', 'code-water');
canvas.setAttribute('aria-hidden', 'true');
const ctx = canvas.getContext('2d');
let rings = [], raf = 0, dpr = 1;
function paint(now) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  rings = rings.filter(r => now - r.t < r.dur);
  rings.forEach(r => {
    if (now < r.t) return;
    const p = (now - r.t) / r.dur, rx = 6 + (1 - Math.pow(1 - p, 3)) * r.max, ry = rx / 2.9;
    ctx.lineWidth = 1;
    ctx.globalAlpha = (1 - p) * (r.red ? .78 : .5); ctx.strokeStyle = r.red ? '#9e2a3b' : '#d8e2ee';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, rx, ry, 0, 0, 6.283); ctx.stroke();
    ctx.globalAlpha = (1 - p) * .22; ctx.strokeStyle = '#e6edf7';
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 1.5, rx, ry, 0, .35, 2.8); ctx.stroke();
  });
  ctx.globalAlpha = 1;
  raf = rings.length ? requestAnimationFrame(paint) : 0; // в тишине цикла нет
}
function drop(x, y, red) {
  if (!ctx || reduced.matches || document.hidden || !inRoom()) return;
  const box = canvas.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const t = performance.now();
  rings.push({ x, y, t, max: 150, dur: 1250, red: false }, { x, y, t: t + 120, max: 92, dur: 1000, red: !!red });
  if (rings.length > 12) rings = rings.slice(-12);
  if (!raf) raf = requestAnimationFrame(paint);
}
function ripple(node, red) {
  const a = node.getBoundingClientRect(), b = canvas.getBoundingClientRect();
  drop(a.left + a.width / 2 - b.left, a.top + a.height / 2 - b.top, red);
}
function stopWater() {
  cancelAnimationFrame(raf); raf = 0; rings = [];
  if (ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
}

/* ---------- разметка ---------- */
const root = el('div', 'code-root'), content = el('div', 'code-content');
const head = el('header', 'code-head');
head.append(el('p', 'code-arch', `02 // CODE · РЕДАКЦИЯ ${edition}`), el('h2', 'code-title', 'КОДЕКС ЗА ДВЕРЬЮ'));
const rail = el('nav', 'code-rail'), track = el('span', 'code-track'), fill = el('i', 'code-fill');
rail.setAttribute('aria-label', 'Пункты кодекса');
track.append(fill); rail.append(track);
const list = el('ol', 'code-list'), items = [], ticks = [];

/* печать №3: до первого касания воды это тихое отражение */
let seal = null, zone = null, known = W.seals.has(3);
function arm() {
  seal.classList.add('secret-seal'); seal.dataset.seal = '3'; // дальше клик собирает core.js
  seal.classList.toggle('is-found', known);
  seal.setAttribute('aria-label', known ? 'Печать 3 собрана' : 'Забрать печать 3');
}
function revealSeal() {
  if (!seal || seal.classList.contains('secret-seal')) return;
  arm(); ripple(seal); sfx('drop');
}
function reflection(roman) {
  zone = el('div', 'code-reflect');
  const echo = el('span', 'code-echo', roman); echo.setAttribute('aria-hidden', 'true');
  seal = button('code-seal'); seal.setAttribute('aria-label', 'Отражение под чёрной чертой');
  const star = svg('svg', { viewBox: '0 0 18 18', 'aria-hidden': 'true' });
  star.append(svg('path', { d: 'M9 1l4 8-4 8-4-8zM1 9h16' }));
  seal.append(star, el('span', '', 'III'));
  zone.append(echo, seal);
  return zone;
}

rules.forEach((r, i) => {
  const li = el('li', r.critical ? 'code-rule is-critical' : 'code-rule'); li.dataset.i = i;
  const numeral = el('div', 'code-numeral'); numeral.setAttribute('aria-hidden', 'true');
  numeral.append(el('span', '', r.roman), el('span', 'code-mirror', r.roman));
  const body = el('div', 'code-body'), meta = el('p', 'code-meta'), kanji = el('span', 'code-kanji', r.kanji);
  kanji.setAttribute('aria-hidden', 'true');
  meta.append(kanji, el('span', 'code-dash'), el('span', 'code-stamp', r.stamp));
  body.append(meta, el('h3', 'code-name', r.title), el('p', 'code-note', r.note));
  if (r.verdict) body.append(el('p', 'code-verdict', r.verdict));
  if (r.details) {
    const toggle = button('code-more', 'УСЛОВИЯ'), panel = el('div', 'code-details'), inner = el('div');
    toggle.append(el('span', 'code-arrow', '↓'));
    panel.id = `code-details-${i}`; panel.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-controls', panel.id);
    inner.append(el('p', 'code-detail', r.details)); panel.append(inner);
    toggle.addEventListener('click', () => {
      const open = !panel.classList.contains('is-open');
      panel.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open)); panel.setAttribute('aria-hidden', String(!open));
      ripple(toggle); sfx('drop');
    });
    body.append(toggle, panel);
  }
  li.append(numeral, body);
  if (r.hasSecretSeal) {
    li.append(reflection(r.roman));
    li.addEventListener('click', revealSeal);
  }
  list.append(li); items.push(li);
  const tick = button(r.critical ? 'code-tick is-critical' : 'code-tick', r.roman);
  tick.setAttribute('aria-label', `Пункт ${r.roman}: ${r.title}`);
  tick.addEventListener('click', () => li.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'center' }));
  rail.append(tick); ticks.push(tick);
});

/* ---------- клеймо 印 ---------- */
const ritual = el('div', 'code-ritual'), holdBtn = button('code-hold');
holdBtn.setAttribute('aria-label', 'Удерживайте, чтобы подтвердить место за столом');
holdBtn.setAttribute('aria-pressed', 'false');
const ringSvg = svg('svg', { viewBox: '0 0 112 112', 'aria-hidden': 'true' }), arc = svg('circle', { class: 'code-arc', cx: 56, cy: 56, r: 54 });
ringSvg.append(arc); holdBtn.append(ringSvg, el('span', 'code-seal-kanji', '印'));
const status = el('p', 'code-status', 'ПОДТВЕРДИТЬ МЕСТО ЗА СТОЛОМ');
status.setAttribute('aria-live', 'polite');
const next = button('code-next', '03 // ALLIANCE →');
next.dataset.goRoom = 'alliance'; // переход делает роутер core.js
next.append(el('small', '', '13 ДОМОВ · 02 ПРОЕКТА'));
ritual.append(el('p', 'code-caption', 'КОДЕКС ПРОЧИТАН · УДЕРЖИВАЙ ПЕЧАТЬ'), holdBtn, status, next);

function readTime() {
  try {
    const v = localStorage.getItem(ACCEPT_KEY);
    if (v && TIME.test(v)) return v;
    if (v) localStorage.removeItem(ACCEPT_KEY);
  } catch (e) { /* хранилище недоступно */ }
  return '';
}
let accepted = readTime(), holding = false, value = 0, holdRaf = 0, last = 0, tickAt = 0;
const paintArc = () => { arc.style.strokeDashoffset = String(ARC * (1 - value)); };
function showAccepted() {
  value = 1; paintArc();
  ritual.classList.add('is-accepted'); holdBtn.setAttribute('aria-pressed', 'true');
  status.textContent = `ПРИНЯТ · ${accepted}`;
  if (zone && !known) zone.classList.add('is-hinting');
}
function accept() {
  holding = false; W.audio.holdTension(0);
  const d = new Date();
  accepted = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  try { localStorage.setItem(ACCEPT_KEY, accepted); } catch (e) { /* только на этот визит */ }
  showAccepted(); ritual.classList.add('is-flash');
  sfx('seat'); notify(); ripple(holdBtn);
}
function holdFrame(now) {
  const dt = Math.max(0, now - last); last = now; holdRaf = 0;
  value = Math.min(1, Math.max(0, value + (holding ? dt : -3 * dt) / 1200));
  paintArc();
  if (holding) {
    W.audio.holdTension(value * .37); // gain не выше 0.06
    if (value >= 1) return accept();
    if (now - tickAt >= 280) { tickAt = now; ripple(holdBtn); tap(); }
  }
  if (holding || value > 0) holdRaf = requestAnimationFrame(holdFrame);
}
function press() {
  if (accepted || holding || reduced.matches) return;
  holding = true; last = tickAt = performance.now();
  if (!holdRaf) holdRaf = requestAnimationFrame(holdFrame);
}
function release() { if (holding) { holding = false; W.audio.holdTension(0); } }
const isHoldKey = e => e.key === ' ' || e.key === 'Enter';
holdBtn.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); press(); });
['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(n => holdBtn.addEventListener(n, release));
holdBtn.addEventListener('keydown', e => { if (isHoldKey(e) && !reduced.matches) { e.preventDefault(); if (!e.repeat) press(); } });
holdBtn.addEventListener('keyup', e => { if (isHoldKey(e)) release(); });
holdBtn.addEventListener('click', () => { if (reduced.matches && !accepted) accept(); });
['contextmenu', 'selectstart'].forEach(n => holdBtn.addEventListener(n, e => e.preventDefault()));

content.append(head, rail, list, ritual); root.append(canvas, el('div', 'code-veil'), content);
mount.textContent = ''; mount.append(root);
if (accepted) showAccepted();

content.addEventListener('click', e => { // касание воды
  if (e.target.closest('button')) return;
  const box = canvas.getBoundingClientRect();
  drop(e.clientX - box.left, e.clientY - box.top); sfx('drop');
});
document.addEventListener('click', e => { // после core.js: свой тост поверх общего
  if (!seal || !seal.contains(e.target) || !seal.classList.contains('secret-seal')) return;
  if (known) return W.toast('ПЕЧАТЬ 03 · УЖЕ В КОЛЛЕКЦИИ');
  if (!W.seals.has(3)) return;
  known = true; arm(); zone.classList.remove('is-hinting');
  W.toast('ПЕЧАТЬ 03 / 05 НАЙДЕНА'); notify(); ripple(seal); later(() => ripple(seal), 180);
}, true);

/* ---------- фокус правила ---------- */
let observer = null, active = -1;
const struck = new Map();
function focusRule(i) {
  if (i === active) return;
  active = i;
  items.forEach((li, k) => li.classList.toggle('is-focus', k === i));
  ticks.forEach((t, k) => {
    if (k === i) { t.setAttribute('aria-current', 'step'); t.classList.add('is-seen'); } else t.removeAttribute('aria-current');
  });
  fill.style.transform = `scaleX(${(i + 1) / items.length})`;
  const now = performance.now();
  if (now - (struck.get(i) || -1e4) < 650) return;
  struck.set(i, now);
  items[i].classList.remove('is-struck'); void items[i].offsetWidth; items[i].classList.add('is-struck');
  later(() => ripple(items[i].querySelector('.code-kanji'), rules[i].critical), 150);
  sfx('stamp'); tap();
}
function leave() {
  if (observer) observer.disconnect();
  observer = null;
  timers.forEach(clearTimeout); timers.clear();
  release(); cancelAnimationFrame(holdRaf); holdRaf = 0;
  if (!accepted) { value = 0; paintArc(); }
  stopWater();
}
W.onRoomEnter('code', () => {
  leave(); active = -1; struck.clear();
  known = W.seals.has(3);
  if (seal && known) arm();
  if (!window.IntersectionObserver) { items.forEach(li => li.classList.add('is-focus')); return; }
  observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting && inRoom()) focusRule(Number(entry.target.dataset.i));
  }), { root: scroller, rootMargin: '-48% 0px -48% 0px' });
  items.forEach(li => observer.observe(li));
});
W.onRoomLeave('code', leave);
document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); stopWater(); } });
})();
