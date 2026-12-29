/* DEALER FAMILY · 02 // CODE · «Кодекс за дверью» */
(() => {
'use strict';
const W = window.DealerWorld, mount = document.getElementById('mount-code');
const rules = W && W.data && W.data.rules;
if (!mount || !Array.isArray(rules) || !rules.length || mount.querySelector('.code-root')) return;

const scroller = mount.closest('.room-scroll');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const edition = (W.data.rooms && W.data.rooms.code && W.data.rooms.code.edition) || '05.08.2025';
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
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
const canvas = el('canvas', 'code-water'), stage = el('div', 'code-stage'), video = el('video');
stage.setAttribute('aria-hidden', 'true');
video.muted = video.defaultMuted = video.loop = video.playsInline = true;
video.controls = false; video.preload = 'metadata'; video.poster = 'assets/bg/code-water.jpg';
video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', ''); video.setAttribute('disablepictureinpicture', '');
const haze = el('div', 'code-haze');
stage.append(video, haze, canvas);
function videoAllowed() {
  const net = navigator.connection;
  return !reduced.matches && !(net && (net.saveData === true || net.effectiveType === '2g' || net.effectiveType === 'slow-2g'));
}
function syncVideo() { // у конца петли и на паузе остаётся постер
  const d = video.duration, t = video.currentTime;
  const tail = d > 1.2 && t >= d - .8; // timeupdate приходит раз в ~0.25 с, берём запас к 0.65
  video.classList.toggle('is-live', !video.paused && !video.error && video.readyState > 2 && !tail);
}
const bindVideo = on => ['playing', 'canplay', 'timeupdate', 'seeked', 'pause', 'error']
  .forEach(n => video[on ? 'addEventListener' : 'removeEventListener'](n, syncVideo));
function stopVideo() { bindVideo(false); video.pause(); video.classList.remove('is-live'); }
function playVideo() {
  if (!videoAllowed()) return stopVideo();
  bindVideo(true);
  if (!video.getAttribute('src')) video.src = 'assets/bg/code-water.mp4';
  const p = video.play(); if (p) p.catch(() => video.classList.remove('is-live'));
}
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

/* ---------- подтверждение и CODE PASS ---------- */
const PASS_KEY = 'dealer_code_pass_v1', AVATAR = 'assets/family/dealer-avatar.jpg', HINT = 'ПОДТВЕРДИТЬ МЕСТО ЗА СТОЛОМ';
const cleanNick = v => Array.from(String(v || '').replace(/[\u0000-\u001f\u007f]/g, '').trim()).slice(0, 20).join('');
function readPass() {
  try {
    const p = JSON.parse(localStorage.getItem(PASS_KEY));
    if (p && typeof p.nick === 'string' && (p.role === 'member' || p.role === 'guest') && TIME.test(p.time)) return { nick: cleanNick(p.nick), role: p.role, time: p.time };
  } catch (e) { /* пусто или недоступно */ }
  return null;
}
function savePass(p) {
  try { if (p) localStorage.setItem(PASS_KEY, JSON.stringify(p)); else localStorage.removeItem(PASS_KEY); } catch (e) { /* только на этот визит */ }
}
let pass = readPass(), accepted = !!pass, role = pass ? pass.role : 'member';
let holding = false, value = 0, holdRaf = 0, last = 0, tickAt = 0;
const roleText = r => r === 'member' ? 'MEMBER · d07' : 'GUEST · PASS';
const passNo = () => `NO. 0508-${pass.time.replace(':', '')}`;
const shownName = () => pass.nick || (pass.role === 'member' ? 'MEMBER · d07' : 'GUEST · d07');
const statusLine = () => pass.nick ? roleText(pass.role) : 'CODE SIGNED'; // без двух одинаковых строк
const signed = () => `印 · КОДЕКС ПОДПИСАН · ${edition}`;

const ritual = el('div', 'code-ritual'), form = el('div', 'code-form'), input = el('input', 'code-input'), roles = el('div', 'code-roles');
input.type = 'text'; input.maxLength = 20; input.autocomplete = 'off'; input.placeholder = 'НИК ИЛИ @USERNAME (НЕОБЯЗАТЕЛЬНО)'; input.spellcheck = false;
input.setAttribute('aria-label', 'Ваш ник');
if (pass) input.value = pass.nick;
const roleButtons = ['member', 'guest'].map(r => {
  const b = button('code-role', r.toUpperCase());
  b.setAttribute('aria-pressed', String(r === role));
  b.addEventListener('click', () => { role = r; roleButtons.forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
  roles.append(b); return b;
});
form.append(input, roles);

const holdBtn = button('code-hold');
holdBtn.setAttribute('aria-label', 'Удерживайте, чтобы подписать кодекс');
const ringSvg = svg('svg', { viewBox: '0 0 128 128', 'aria-hidden': 'true' });
const ridges = [10, 18, 26, 34, 42].map(r => `M${64 - r} ${64 + r * .7}V60A${r} ${r} 0 0 1 ${64 + r} 60V${64 + r * .7}`).concat('M64 3a61 61 0 1 1-.1 0');
ridges.forEach(d => ringSvg.append(svg('path', { d, class: 'code-ridge' })));
const arcs = ridges.map(d => svg('path', { d, class: 'code-arc', pathLength: 100 }));
ringSvg.append(...arcs); holdBtn.append(ringSvg, el('span', 'code-seal-kanji', '印'));
const status = el('p', 'code-status', HINT);
status.setAttribute('aria-live', 'polite');
input.addEventListener('input', () => { status.textContent = HINT; });

const done = el('div', 'code-done'), imprint = el('p', 'code-imprint'), card = el('div', 'code-pass');
const actions = el('div', 'code-actions'), preview = el('img', 'code-preview'), tip = el('p', 'code-tip', 'Удерживайте картинку, чтобы сохранить');
preview.alt = 'Ваш CODE PASS'; preview.hidden = tip.hidden = true;
[['СОХРАНИТЬ PASS · 4:5', 1350], ['9:16', 1920]].forEach(([label, height]) => {
  const b = button('code-act', label); b.addEventListener('click', () => exportPass(height)); actions.append(b);
});
const edit = button('code-act', 'ИЗМЕНИТЬ НИК');
actions.append(edit);
const next = button('code-next', '03 // ALLIANCE →');
next.dataset.goRoom = 'alliance';
next.append(el('small', '', '13 ДОМОВ · 02 ПРОЕКТА'));
done.append(imprint, card, actions, preview, tip);
ritual.append(el('p', 'code-caption', 'ПОДТВЕРЖДЕНИЕ КОДЕКСА · УДЕРЖИВАЙ ПЕЧАТЬ'), form, holdBtn, status, done, next);

function avatarImg(cls) {
  const img = el('img', cls); img.alt = '';
  img.addEventListener('error', () => img.remove());
  img.src = AVATAR; return img;
}
function buildCard() {
  const top = el('div', 'code-pass-top'), mid = el('div'), foot = el('div', 'code-pass-foot');
  top.append(el('span', '', 'DEALER FAMILY · EST. 07.07.2022'), avatarImg('code-medal'));
  mid.append(el('p', 'code-nick', shownName()), el('p', 'code-pass-line', statusLine()), el('p', 'code-pass-line', passNo()));
  foot.append(el('span', '', signed()), el('span', 'code-star', 'ST★R'));
  card.textContent = ''; card.append(avatarImg('code-pass-bg'), top, mid, foot);
}
const loadImage = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function drawPass(height, avatar) {
  const c = el('canvas'), g = c.getContext('2d'), w = 1080;
  c.width = w; c.height = height;
  const bg = g.createLinearGradient(0, 0, w, height);
  bg.addColorStop(0, '#0d1522'); bg.addColorStop(.62, '#04060b'); g.fillStyle = bg; g.fillRect(0, 0, w, height);
  const cover = (cx, cy, bw, bh) => {
    const s = Math.max(bw / avatar.width, bh / avatar.height);
    g.drawImage(avatar, cx - avatar.width * s / 2, cy - avatar.height * s / 2, avatar.width * s, avatar.height * s);
  };
  if (avatar) {
    g.globalAlpha = .24; cover(w / 2, height / 2, w, height); g.globalAlpha = 1;
    g.save(); g.beginPath(); g.arc(w - 140, 140, 60, 0, 6.283); g.clip(); cover(w - 140, 140, 120, 120); g.restore();
  }
  g.strokeStyle = 'rgba(216,226,238,.3)'; g.lineWidth = 2; g.strokeRect(36, 36, w - 72, height - 72);
  const text = (t, y, font, color = '#e6edf7', max = w - 160) => { g.font = font; g.fillStyle = color; g.fillText(t, 80, y, max); };
  const mono = size => `400 ${size}px "JetBrains Mono", monospace`, pale = '#a2c2e8';
  text('DEALER FAMILY · EST. 07.07.2022', 150, mono(30), pale, 760);
  text(shownName(), height - 390, '700 84px Unbounded, sans-serif');
  text(statusLine(), height - 300, mono(38), pale);
  text(passNo(), height - 240, mono(38), pale);
  text(signed(), height - 100, mono(28), '#e6edf7', 680);
  g.save(); g.translate(w - 170, height - 120); g.rotate(-.14); g.strokeRect(-78, -36, 156, 72);
  g.font = mono(34); g.textAlign = 'center'; g.fillText('ST★R', 0, 12); g.restore();
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
let exporting = false;
async function exportPass(height) {
  if (exporting || !pass) return;
  exporting = true;
  try {
    if (document.fonts) await Promise.all([document.fonts.load('700 84px Unbounded', shownName()), document.fonts.load('400 30px "JetBrains Mono"')]).catch(() => {});
    const avatar = await loadImage(AVATAR);
    let blob;
    try { blob = await drawPass(height, avatar); } catch (e) { blob = await drawPass(height, null); } // file:// не даёт читать картинку
    if (!blob || !pass) return;
    const name = `dealer-code-pass-${pass.time.replace(':', '')}.png`;
    if (preview.src.startsWith('blob:')) URL.revokeObjectURL(preview.src);
    preview.src = URL.createObjectURL(blob); preview.hidden = tip.hidden = false;
    const file = window.File ? new File([blob], name, { type: 'image/png' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
    else { const a = el('a'); a.href = preview.src; a.download = name; document.body.append(a); a.click(); a.remove(); }
  } catch (e) {
    W.toast('Не удалось собрать PASS, сделайте скриншот');
  } finally { exporting = false; }
}

const paintArc = () => arcs.forEach(a => { a.style.strokeDashoffset = String(100 * (1 - value)); });
function showAccepted() {
  value = 1; paintArc(); buildCard();
  imprint.textContent = `ПОДПИСАНО · ${pass.time}`;
  ritual.classList.add('is-accepted');
  if (zone && !known) zone.classList.add('is-hinting');
}
function heavy() {
  if (W.audio.isMuted) return;
  try {
    const app = window.Telegram && window.Telegram.WebApp;
    if (app && app.HapticFeedback && app.platform !== 'unknown') app.HapticFeedback.impactOccurred('heavy');
    else W.utils.triggerHaptic(40);
  } catch (e) { /* без вибрации */ }
}
function accept() {
  holding = false; W.audio.holdTension(0);
  const d = new Date(), time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  pass = { nick: cleanNick(input.value), role, time }; accepted = true; savePass(pass);
  input.blur(); showAccepted();
  ritual.classList.remove('is-slam'); void ritual.offsetWidth; ritual.classList.add('is-slam');
  sfx('seat'); heavy(); ripple(imprint);
}
function holdFrame(now) {
  const dt = Math.max(0, now - last); last = now; holdRaf = 0;
  value = Math.min(1, Math.max(0, value + (holding ? dt : -3 * dt) / 1200));
  paintArc();
  if (holding) {
    W.audio.holdTension(value * .37, 65);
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
edit.addEventListener('click', () => {
  pass = null; accepted = false; savePass(null); value = 0; paintArc();
  ritual.classList.remove('is-accepted', 'is-slam'); preview.hidden = tip.hidden = true;
  status.textContent = HINT; input.focus({ preventScroll: true });
});

content.append(head, rail, list, ritual); root.append(stage, el('div', 'code-veil'), content);
mount.textContent = ''; mount.append(root);
if (accepted) showAccepted();

content.addEventListener('click', e => { // касание воды
  if (e.target.closest('button, input, .code-pass, .code-preview')) return;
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
  stopWater(); stopVideo();
}
W.onRoomEnter('code', () => {
  leave(); playVideo(); active = -1; struck.clear();
  known = W.seals.has(3);
  if (seal && known) arm();
  if (!window.IntersectionObserver) { items.forEach(li => li.classList.add('is-focus')); return; }
  observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting && inRoom()) focusRule(Number(entry.target.dataset.i));
  }), { root: scroller, rootMargin: '-48% 0px -48% 0px' });
  items.forEach(li => observer.observe(li));
});
W.onRoomLeave('code', leave);
document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); stopWater(); video.pause(); } else if (inRoom()) playVideo(); });
})();
