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
/* core.js не отдаёт свой AudioContext: запоминаем его и лимитер в момент создания */
let ac = null, bus = null, partial = null;
const AudioBase = window.BaseAudioContext || window.AudioContext || window.webkitAudioContext;
if (AudioBase) {
  const proto = AudioBase.prototype, make = proto.createDynamicsCompressor;
  proto.createDynamicsCompressor = function () {
    const node = make.call(this);
    ac = this; bus = node; proto.createDynamicsCompressor = make;
    return node;
  };
}
function voice(src, out, t, dur, peak, rise) {
  const g = ac.createGain();
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  out.connect(g); g.connect(bus);
  src.onended = () => g.disconnect(); src.start(t); src.stop(t + dur + .02);
}
function boom() {
  if (W.audio.isMuted) return;
  if (!ac || ac.state !== 'running') return sfx('slam');
  const t = ac.currentTime;
  [['sine', 125, 48, .24, .42], ['triangle', 210, 82, .115, .16]].forEach(([type, from, to, dur, peak]) => {
    const o = ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    voice(o, o, t, dur, peak, .003);
  });
  const noise = ac.createBufferSource(), low = ac.createBiquadFilter();
  noise.buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * .08), ac.sampleRate);
  const data = noise.buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  low.type = 'lowpass'; low.frequency.setValueAtTime(1100, t); low.frequency.exponentialRampToValueAtTime(360, t + .06);
  noise.connect(low); voice(noise, low, t, .06, .14, .002);
}
function harmonic(v) { // тихая вторая гармоника 130 -> 208 Гц
  if (!ac || W.audio.isMuted) return;
  if (!partial) {
    const o = ac.createOscillator(), g = ac.createGain(); g.gain.value = 0;
    o.connect(g); g.connect(bus); o.start(); partial = { o, g };
  }
  partial.o.frequency.setTargetAtTime(130 + 78 * v, ac.currentTime, .05);
  partial.g.gain.setTargetAtTime(.035 * v, ac.currentTime, .05);
}
function stopHarmonic() {
  if (!partial) return;
  const { o, g } = partial; partial = null;
  g.gain.setTargetAtTime(0, ac.currentTime, .03); o.onended = () => g.disconnect(); o.stop(ac.currentTime + .2);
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
    const p = (now - r.t) / r.dur, rx = 6 + (1 - Math.pow(1 - p, 3)) * r.max, ry = rx / 2.9, tone = r.red ? '158,42,59' : '216,226,238';
    const light = ctx.createLinearGradient(r.x - rx, r.y - ry, r.x + rx, r.y + ry);
    light.addColorStop(0, `rgba(${tone},1)`); light.addColorStop(.55, `rgba(${tone},.5)`); light.addColorStop(1, `rgba(${tone},.08)`);
    ctx.strokeStyle = light; ctx.beginPath(); ctx.ellipse(r.x, r.y, rx, ry, 0, 0, 6.283);
    const a = (1 - p) * (r.red ? 1 : .85);
    ctx.lineWidth = 3; ctx.globalAlpha = a * .22; ctx.stroke();
    ctx.lineWidth = 1; ctx.globalAlpha = a * .72; ctx.stroke();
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
head.append(el('h2', 'code-arch', `РЕДАКЦИЯ ${edition} · КОДЕКС ЗА ДВЕРЬЮ`));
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

/* цифра и отражение делят одну базовую линию, поэтому шов не зависит от шрифта */
function numeralArt(roman, i) {
  const art = svg('svg', { viewBox: '0 0 200 200' }), defs = svg('defs', {});
  const wet = svg('linearGradient', { id: `codeWet${i}`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 100, x2: 0, y2: 6 });
  [[0, .16], [.42, .05], [.82, 0]].forEach(([offset, a]) => wet.append(svg('stop', { offset, 'stop-color': '#d8e2ee', 'stop-opacity': a })));
  const word = fill => { const t = svg('text', { x: 100, y: 100, 'text-anchor': 'middle', fill }); t.textContent = roman; return t; };
  const mirror = svg('g', { transform: 'translate(0 178) scale(1 -.78)' });
  mirror.append(word(`url(#codeWet${i})`));
  const ink = svg('linearGradient', { id: `codeInk${i}`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 6, x2: 0, y2: 104 });
  ink.append(svg('stop', { offset: 0, 'stop-color': '#e6edf7', 'stop-opacity': .26 }), svg('stop', { offset: 1, 'stop-color': '#7cc4ff', 'stop-opacity': .04 }));
  defs.append(wet, ink);
  art.append(defs, word(`url(#codeInk${i})`), mirror, svg('path', { d: 'M34 100.5H166', class: 'code-waterline' }));
  return art;
}

rules.forEach((r, i) => {
  const li = el('li', r.critical ? 'code-rule is-critical' : 'code-rule'); li.dataset.i = i;
  const numeral = el('div', 'code-numeral'); numeral.setAttribute('aria-hidden', 'true');
  numeral.append(numeralArt(r.roman, i));
  const body = el('div', 'code-body'), meta = el('p', 'code-meta'), kanji = el('span', 'code-kanji', r.kanji);
  kanji.setAttribute('aria-hidden', 'true');
  meta.append(kanji, el('span', 'code-dash'), el('span', 'code-stamp', r.stamp));
  body.append(meta, el('h3', 'code-name', r.title), el('p', 'code-note', r.note), el('span', 'code-read', `ПРОЧТЕНО · ${r.roman}`));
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
      li.classList.remove('is-open'); void li.offsetWidth; li.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open)); panel.setAttribute('aria-hidden', String(!open));
      sfx('drop');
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
  tick.addEventListener('click', () => {
    const behavior = reduced.matches ? 'auto' : 'smooth';
    if (!i) scroller.scrollTo({ top: 0, behavior }); else li.scrollIntoView({ behavior, block: 'start' });
  });
  rail.append(tick); ticks.push(tick);
});

/* ---------- подтверждение и CODE PASS ---------- */
const PASS_KEY = 'dealer_code_pass_v1', AVATAR = 'assets/family/dealer-avatar.jpg';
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
  b.addEventListener('click', () => { role = r; closeSheet(); roleButtons.forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
  roles.append(b); return b;
});
const nickWrap = el('div', 'code-nickline'), measure = el('span', 'code-nick-measure'), glow = el('span', 'nick-ice-glow');
measure.setAttribute('aria-hidden', 'true'); glow.setAttribute('aria-hidden', 'true');
nickWrap.append(input, measure, glow);
form.append(nickWrap, roles);
function updateNickGlow() {
  measure.textContent = input.value;
  const width = input.value.length ? Math.min(Math.max(measure.offsetWidth + 10, 18), nickWrap.clientWidth) : 0;
  nickWrap.style.setProperty('--nick-glow-w', `${width}px`);
  nickWrap.classList.toggle('has-value', input.value.length > 0);
}
let kbTimers = [], baseHeight = window.innerHeight;
const setPad = v => root.style.setProperty('--code-kb-pad', v);
function clearPad() {
  if (holding) { kbTimers.push(setTimeout(clearPad, 400)); return; } // не выдёргиваем печать из-под пальца
  if (document.activeElement !== input) setPad('0px');
}
function dropKeyboardRoom() {
  kbTimers.forEach(clearTimeout); kbTimers = [setTimeout(clearPad, 320)];
}
function fitKeyboard() {
  if (document.activeElement !== input) return;
  const vv = window.visualViewport, height = vv ? vv.height : window.innerHeight, offset = vv ? vv.offsetTop : 0;
  baseHeight = Math.max(baseHeight, window.innerHeight);
  const kb = Math.max(0, baseHeight - height - offset); // Android WebView сжимает и innerHeight
  setPad(kb > 80 ? `${kb + 120}px` : '0px');
  const box = nickWrap.getBoundingClientRect(), low = offset + height - 44, high = rail.getBoundingClientRect().bottom + 16;
  const delta = box.bottom > low ? box.bottom - low : box.top < high ? box.top - high : 0;
  if (kb > 80 && delta) scroller.scrollBy({ top: delta, behavior: reduced.matches ? 'auto' : 'smooth' });
}
function queueFit() {
  kbTimers.forEach(clearTimeout);
  kbTimers = [160, 360].map(ms => setTimeout(fitKeyboard, ms));
}
input.addEventListener('input', updateNickGlow);
input.addEventListener('focus', () => { baseHeight = Math.max(baseHeight, window.innerHeight); nickWrap.classList.add('is-focused'); updateNickGlow(); queueFit(); });
input.addEventListener('blur', () => { nickWrap.classList.remove('is-focused'); dropKeyboardRoom(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (nickWrap.isConnected) updateNickGlow(); });
function releaseNickFocus() {
  if (document.activeElement === input) input.blur();
  try { if (window.getSelection) window.getSelection().removeAllRanges(); } catch (e) { /* нет выделения */ }
  dropKeyboardRoom();
}
roleButtons.forEach(b => ['pointerdown', 'touchstart', 'click'].forEach(n => b.addEventListener(n, releaseNickFocus, { passive: true })));
input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); releaseNickFocus(); } });

const holdBtn = button('code-hold');
holdBtn.setAttribute('aria-label', 'Удерживайте, чтобы подписать кодекс');
const ringSvg = svg('svg', { viewBox: '0 0 128 128', 'aria-hidden': 'true' });
const defs = svg('defs', {}), ringTone = svg('linearGradient', { id: 'codeRing', x1: 0, y1: 1, x2: 1, y2: 0 });
[['0', '#4b8fe8'], ['1', '#e6edf7']].forEach(([offset, color]) => ringTone.append(svg('stop', { offset, 'stop-color': color })));
const fillClip = svg('clipPath', { id: 'codeFill' }), level = svg('rect', { x: 0, y: 96, width: 128, height: 128 });
fillClip.append(level); defs.append(ringTone, fillClip);
const live = svg('g', { 'clip-path': 'url(#codeFill)' });
ringSvg.append(defs, svg('circle', { cx: 64, cy: 64, r: 54, class: 'code-ticks' }));
[10, 18, 26, 34, 42].forEach(r => {
  const d = `M${64 - r} ${64 + r * .7}V60A${r} ${r} 0 0 1 ${64 + r} 60V${64 + r * .7}`;
  ringSvg.append(svg('path', { d, class: 'code-ridge' })); live.append(svg('path', { d, class: 'code-ridge-live' }));
});
const arc = svg('path', { d: 'M64 3a61 61 0 1 1-.1 0', class: 'code-arc', pathLength: 100 });
ringSvg.append(live, arc);
holdBtn.append(ringSvg, el('span', 'code-seal-kanji', '印'));

const done = el('div', 'code-done'), card = el('div', 'code-pass');
const actions = el('div', 'code-actions'), formats = el('div', 'code-roles'), row = el('div', 'code-row');
const saveBtn = button('code-save', 'СОХРАНИТЬ PASS'), shareBtn = button('code-share', 'ПОДЕЛИТЬСЯ'), edit = button('code-edit', 'ИЗМЕНИТЬ НИК');
let format = 1350;
const formatButtons = [['4:5', 1350], ['9:16', 1920]].map(([label, height]) => {
  const b = button('code-role', label);
  b.setAttribute('aria-pressed', String(height === format));
  b.setAttribute('aria-label', height === 1350 ? 'Формат 4:5, пост' : 'Формат 9:16, сторис');
  b.addEventListener('click', () => setFormat(height));
  formats.append(b); return [b, height];
});
function setFormat(height) {
  format = height; closeSheet();
  done.classList.toggle('is-story', height === 1920);
  formatButtons.forEach(([b, h]) => b.setAttribute('aria-pressed', String(h === height)));
  if (pass && inRoom()) render(height).catch(() => {});
}
saveBtn.addEventListener('click', () => pick(false));
shareBtn.addEventListener('click', () => pick(true));
row.append(saveBtn, shareBtn); actions.append(formats, row, edit);

/* запасной путь для WebView: готовая картинка в отдельном окне */
const sheet = el('div', 'code-sheet'), panel = el('div', 'code-panel'), shut = button('code-shut', '×');
const shot = el('img', 'code-preview');
shot.alt = 'Ваш CODE PASS'; shut.setAttribute('aria-label', 'Закрыть'); sheet.hidden = true;
panel.append(shut, shot, el('p', 'code-tip', 'Зажми картинку -> Сохранить')); sheet.append(panel); document.body.append(sheet);
const sheetShare = button('code-share', 'ПОДЕЛИТЬСЯ');
sheetShare.addEventListener('click', () => pick(true)); panel.append(sheetShare);
function closeSheet() {
  sheet.hidden = true; shot.removeAttribute('src');
}
shut.addEventListener('click', closeSheet);
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });
const next = button('code-next', '03 // ALLIANCE →');
next.dataset.goRoom = 'alliance';
next.append(el('small', '', '13 ДОМОВ · 02 ПРОЕКТА'));
const signedBar = el('div', 'code-signed'), signedText = el('span');
const wet = svg('svg', { viewBox: '0 0 128 128', class: 'code-wet', 'aria-hidden': 'true' });
const ragged = (radius, rough) => 'M' + Array.from({ length: 48 }, (_, k) => {
  const t = k / 48 * 6.283, d = radius + ((k * 37) % 9 - 4) * rough;
  return `${(64 + Math.cos(t) * d).toFixed(1)} ${(64 + Math.sin(t) * d).toFixed(1)}`;
}).join('L') + 'Z';
const turn = 'rotate(-4.5 64 64)';
const wetKanji = svg('text', { x: 64, y: 78, 'text-anchor': 'middle', transform: turn, class: 'wet-k' });
wetKanji.textContent = '印';
wet.append(svg('circle', { cx: 64, cy: 64, r: 54, class: 'wet-core' }), svg('path', { d: ragged(58, .8), class: 'wet-a' }),
  svg('path', { d: ragged(55, 1.1), class: 'wet-a2' }), svg('path', { d: ragged(47, .4), class: 'wet-b' }),
  svg('rect', { x: 39, y: 39, width: 50, height: 50, transform: turn, class: 'wet-c' }), wetKanji);
[[67, 2, 3.4], [119, 42, 2.6], [101, 114, 3.2], [13, 92, 2.2]].forEach(([cx, cy, r]) => wet.append(svg('circle', { cx, cy, r, class: 'wet-d' })));
signedBar.append(wet, signedText, el('i'));
const frame = el('div', 'code-frame'), shine = el('span', 'code-shine'), vert = el('span', 'code-vert', 'd07 · 証');
shine.setAttribute('aria-hidden', 'true'); vert.setAttribute('aria-hidden', 'true');
const sweep = el('span', 'code-pass-sweep'); sweep.setAttribute('aria-hidden', 'true');
let sweepTimer = 0;
function stopSweep() { clearTimeout(sweepTimer); sweep.classList.remove('is-sweeping'); }
function startSweep() {
  stopSweep(); void sweep.offsetWidth; sweep.classList.add('is-sweeping');
  sweepTimer = setTimeout(stopSweep, 1300);
}
sweep.addEventListener('animationend', stopSweep);
const passInView = window.IntersectionObserver ? new IntersectionObserver(entries => {
  if (entries[0].isIntersecting) { passInView.disconnect(); startSweep(); }
}, { threshold: .6 }) : null;
frame.append(card); done.append(signedBar, frame, actions);
const unit = v => Math.min(1, Math.max(0, v));
let tiltRaf = 0, point = null;
function paintTilt() {
  tiltRaf = 0;
  if (!point) return;
  const box = card.getBoundingClientRect();
  const nx = unit((point.x - box.left) / box.width) * 2 - 1, ny = unit((point.y - box.top) / box.height) * 2 - 1;
  const set = (name, v) => card.style.setProperty(name, v);
  set('--tilt-y', `${(nx * 10).toFixed(2)}deg`); set('--tilt-x', `${(-ny * 9).toFixed(2)}deg`); set('--tilt-scale', '1.018');
  set('--sx', `${(-nx * 10).toFixed(1)}px`); set('--sy', `${(-ny * 7).toFixed(1)}px`);
  shine.style.transform = `translate3d(${(nx * 35).toFixed(1)}%,${(ny * 10).toFixed(1)}%,0)`;
}
function tilt(x, y) {
  if (reduced.matches) return;
  point = { x, y }; card.classList.add('is-touched');
  if (!tiltRaf) tiltRaf = requestAnimationFrame(paintTilt);
}
function settle() {
  cancelAnimationFrame(tiltRaf); tiltRaf = 0; point = null; card.classList.remove('is-touched');
  ['--tilt-x', '--tilt-y', '--tilt-scale', '--sx', '--sy'].forEach(p => card.style.removeProperty(p));
  shine.style.transform = '';
}
// touch-события не обрываются, когда браузер начинает вертикальную прокрутку
const onTouch = e => tilt(e.touches[0].clientX, e.touches[0].clientY);
['touchstart', 'touchmove'].forEach(n => card.addEventListener(n, onTouch, { passive: true }));
['touchend', 'touchcancel'].forEach(n => card.addEventListener(n, settle, { passive: true }));
card.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') tilt(e.clientX, e.clientY); });
card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') settle(); });
card.addEventListener('contextmenu', e => e.preventDefault());
const CAPTION = 'ПОДТВЕРЖДЕНИЕ КОДЕКСА\nУДЕРЖИВАЙ ОТПЕЧАТОК', caption = el('p', 'code-caption', CAPTION);
ritual.append(caption, form, holdBtn, done, next);

let avatarNodes = null;
function avatars() { // грузятся заранее и переиспользуются: карта выезжает сразу с фото
  if (!avatarNodes) avatarNodes = ['code-pass-bg', 'code-medal'].map(cls => {
    const img = el('img', cls);
    img.alt = ''; img.draggable = false; img.loading = 'eager'; img.decoding = 'sync';
    img.addEventListener('error', () => { img.bad = true; img.remove(); });
    img.src = AVATAR;
    if (img.decode) img.decode().catch(() => {});
    return img;
  });
  return avatarNodes.map(img => img.bad ? '' : img);
}
const pair = (a, b) => { const s = el('span', 'code-pair'); s.append(el('span', '', a), el('i', '', ' · '), el('span', '', b)); return s; };
function buildCard() {
  const [silhouette, medal] = avatars();
  const top = el('div', 'code-pass-top'), mid = el('div'), foot = el('div', 'code-pass-foot');
  top.append(pair('DEALER FAMILY', 'EST. 07.07.2022'), medal);
  mid.append(el('p', 'code-nick', shownName()), el('p', 'code-pass-line', statusLine()), el('p', 'code-pass-line', passNo()));
  foot.append(pair('印 · КОДЕКС ПОДПИСАН', edition), el('span', 'code-star', 'ST★R'));
  card.textContent = ''; card.append(silhouette, top, mid, foot, vert, el('span', 'code-edge'), shine, sweep);
}
const loadImage = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function drawPass(height, avatar) {
  const c = el('canvas'), g = c.getContext('2d'), w = 1080;
  c.width = w; c.height = height;
  const bg = g.createLinearGradient(0, 0, w, height);
  bg.addColorStop(0, '#0d1522'); bg.addColorStop(.62, '#030509'); g.fillStyle = bg; g.fillRect(0, 0, w, height);
  const cover = (cx, cy, bw, bh) => {
    const s = Math.max(bw / avatar.width, bh / avatar.height);
    g.drawImage(avatar, cx - avatar.width * s / 2, cy - avatar.height * s / 2, avatar.width * s, avatar.height * s);
  };
  if (avatar) {
    g.globalAlpha = .24; cover(w / 2, height / 2, w, height); g.globalAlpha = 1;
    g.save(); g.beginPath(); g.arc(w - 140, 140, 60, 0, 6.283); g.clip(); cover(w - 140, 140, 120, 120); g.restore();
    g.strokeStyle = 'rgba(75,143,232,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(w - 140, 140, 61, 0, 6.283); g.stroke();
  }
  g.strokeStyle = 'rgba(216,226,238,.3)'; g.lineWidth = 2; g.strokeRect(36, 36, w - 72, height - 72);
  const text = (t, y, font, color = '#e6edf7', max = w - 160) => { g.font = font; g.fillStyle = color; g.fillText(t, 80, y, max); };
  const mono = size => `400 ${size}px "JetBrains Mono", monospace`, pale = '#a2c2e8';
  text('DEALER FAMILY · EST. 07.07.2022', 150, mono(30), pale, 760);
  const plate = g.createLinearGradient(0, height - 560, 0, height - 190);
  [[0, 0], [.24, .82], [.82, .82], [1, 0]].forEach(([at, a]) => plate.addColorStop(at, `rgba(3,5,9,${a})`));
  g.fillStyle = plate; g.fillRect(38, height - 560, w - 76, 370);
  g.fillStyle = 'rgba(216,226,238,.3)';
  for (let y = 260; y < height - 250; y += 24) g.fillRect(52, y, 5, 9);
  g.save(); g.setLineDash([9, 9]); g.strokeStyle = 'rgba(216,226,238,.3)'; g.beginPath(); g.moveTo(80, height - 180); g.lineTo(w - 80, height - 180); g.stroke(); g.restore();
  text(shownName(), height - 390, '700 84px Unbounded, sans-serif', '#e6edf7', w - 240);
  text(statusLine(), height - 300, mono(38), pale);
  text(passNo(), height - 240, mono(38), pale);
  text(signed(), height - 100, mono(28), '#e6edf7', 680);
  g.save(); g.translate(w - 170, height - 120); g.rotate(-.14); g.strokeStyle = 'rgba(216,226,238,.22)'; g.fillStyle = 'rgba(230,237,247,.75)'; g.strokeRect(-78, -36, 156, 72);
  g.font = mono(34); g.textAlign = 'center'; g.fillText('ST★R', 0, 12); g.restore();
  g.save(); g.translate(w - 96, height - 430); g.rotate(Math.PI / 2); g.font = mono(30); g.fillStyle = 'rgba(216,226,238,.22)'; g.fillText('d07 · 証', 0, 0); g.restore();
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
let cache = null; // последний PNG: { key, blob, url }
async function makeBlob(height) {
  if (document.fonts) {
    await Promise.all([document.fonts.load('700 84px Unbounded', shownName()), document.fonts.load('400 30px "JetBrains Mono"')]).catch(() => {});
    await document.fonts.ready;
  }
  const avatar = await loadImage(AVATAR);
  try { return await drawPass(height, avatar); } catch (e) { return drawPass(height, null); }
}
function dropCache() {
  if (cache && cache.url) URL.revokeObjectURL(cache.url);
  cache = null;
}
function render(height) {
  const key = [pass.nick, pass.role, height === 1350 ? '4:5' : '9:16', pass.time].join('|');
  if (!cache || cache.key !== key) {
    dropCache();
    const entry = cache = { key, url: '' };
    entry.blob = makeBlob(height).catch(e => { if (cache === entry) cache = null; throw e; });
  }
  return cache.blob;
}
const cacheUrl = blob => cache.url || (cache.url = URL.createObjectURL(blob));
function canShareFiles() {
  try { return !!(navigator.canShare && window.File && navigator.canShare({ files: [new File([''], 'pass.png', { type: 'image/png' })] })); } catch (e) { return false; }
}
function downloadBlocked() {
  const ua = navigator.userAgent, app = window.Telegram && window.Telegram.WebApp;
  return !('download' in HTMLAnchorElement.prototype) || /; wv\)|Telegram/i.test(ua) ||
    (/iPad|iPhone|iPod/.test(ua) && !/Safari\//.test(ua)) || !!(app && app.platform !== 'unknown' && !/desktop|web/i.test(app.platform));
}
function openSheet(blob, height) {
  closeSheet();
  shot.style.aspectRatio = `1080 / ${height}`; shot.src = cacheUrl(blob);
  sheetShare.hidden = !canShareFiles(); sheet.hidden = false;
}
let isExporting = false;
async function pick(share) {
  if (isExporting || !pass) return;
  isExporting = true;
  const buttons = [saveBtn, shareBtn, sheetShare], pressed = share ? (sheet.hidden ? shareBtn : sheetShare) : saveBtn, label = pressed.textContent;
  buttons.forEach(b => { b.style.minWidth = `${b.offsetWidth}px`; b.disabled = true; b.setAttribute('aria-busy', 'true'); });
  pressed.textContent = 'ГОТОВЛЮ...';
  const height = format, ratio = height === 1350 ? '4:5' : '9:16', name = `dealer-code-pass-${ratio.replace(':', 'x')}.png`;
  try {
    const blob = await render(height);
    if (!blob) throw new Error('empty');
    if (share) {
      pressed.textContent = label; // PNG готов, дальше ждём системное меню
      try { await navigator.share({ files: [new File([blob], name, { type: 'image/png' })] }); }
      catch (e) { if (!e || e.name !== 'AbortError') openSheet(blob, height); }
    } else if (downloadBlocked()) {
      openSheet(blob, height);
    } else {
      const link = el('a');
      link.href = cacheUrl(blob); link.download = name; document.body.append(link); link.click(); link.remove();
      W.toast(`PASS СОХРАНЁН · ${ratio}`);
      pressed.textContent = label;
      await new Promise(ok => setTimeout(ok, 800)); // защита от повторного скачивания
    }
  } catch (e) {
    W.toast('Не удалось собрать PASS, сделайте скриншот');
  } finally {
    isExporting = false; pressed.textContent = label;
    buttons.forEach(b => { b.disabled = false; b.removeAttribute('aria-busy'); b.style.minWidth = ''; });
  }
}

const paintArc = () => { arc.style.strokeDashoffset = String(100 * (1 - value)); level.setAttribute('y', 96 - value * 80); };
function showAccepted() {
  value = 1; paintArc(); buildCard();
  signedText.textContent = `КОДЕКС ПОДПИСАН · ${pass.time}`;
  shareBtn.hidden = !canShareFiles(); if (inRoom()) render(format).catch(() => {});
  ritual.classList.add('is-accepted'); items.forEach(li => li.classList.add('is-read'));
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
  releaseNickFocus(); clearPad(); input.disabled = true;
  holdBtn.classList.add('is-complete'); holdBtn.classList.remove('is-holding'); stopHarmonic();
  W.audio.duckAmbient(true); setTimeout(() => W.audio.duckAmbient(false), 450);
  ritual.classList.remove('is-slam'); holdBtn.classList.remove('is-hit'); void ritual.offsetWidth;
  ritual.classList.add('is-slam'); holdBtn.classList.add('is-hit');
  boom(); notify(); ripple(holdBtn); later(() => ripple(holdBtn), 110);
  const owner = pass, still = reduced.matches;
  later(() => ritual.classList.add('is-leaving'), still ? 0 : 460); // пик удара, пауза, затем уход формы
  later(() => {
    if (pass !== owner) return;
    ritual.classList.remove('is-slam'); holdBtn.classList.remove('is-hit');
    done.classList.remove('is-visible'); ritual.classList.add('is-entering');
    showAccepted(); ritual.classList.remove('is-leaving');
    done.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      done.classList.add('is-visible');
      if (!still) later(startSweep, 220);
    }));
  }, still ? 0 : 750);
}
function holdFrame(now) {
  const dt = Math.max(0, now - last); last = now; holdRaf = 0;
  value = Math.min(1, Math.max(0, value + (holding ? dt : -3 * dt) / 1200));
  paintArc();
  if (holding) {
    W.audio.holdTension(value * .5, 65, 78); harmonic(value); // 65 -> 104 Гц
    if (value >= 1) return accept();
    if (now - tickAt >= 280) { tickAt = now; ripple(holdBtn); tap(); }
  }
  if (holding || value > 0) holdRaf = requestAnimationFrame(holdFrame);
}
function press() {
  if (accepted || holding || reduced.matches) return;
  releaseNickFocus();
  holding = true; holdBtn.classList.add('is-holding'); last = tickAt = performance.now();
  if (!holdRaf) holdRaf = requestAnimationFrame(holdFrame);
}
function release() { stopHarmonic(); holdBtn.classList.remove('is-holding'); if (holding) { holding = false; W.audio.holdTension(0); } }
const isHoldKey = e => e.key === ' ' || e.key === 'Enter';
holdBtn.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); press(); });
['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(n => holdBtn.addEventListener(n, release));
holdBtn.addEventListener('keydown', e => { if (isHoldKey(e) && !reduced.matches) { e.preventDefault(); if (!e.repeat) press(); } });
holdBtn.addEventListener('keyup', e => { if (isHoldKey(e)) release(); });
holdBtn.addEventListener('click', () => { if (reduced.matches && !accepted) accept(); });
['contextmenu', 'selectstart'].forEach(n => holdBtn.addEventListener(n, e => e.preventDefault()));
edit.addEventListener('click', () => {
  pass = null; accepted = false; savePass(null); value = 0; paintArc();
  ritual.classList.remove('is-accepted', 'is-entering', 'is-slam'); holdBtn.classList.remove('is-hit');
  closeSheet(); dropCache(); input.disabled = false; holdBtn.classList.remove('is-complete'); updateNickGlow();
  done.classList.remove('is-visible'); sweep.classList.remove('is-sweeping');
  input.focus({ preventScroll: true });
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
let observer = null, seenObserver = null, active = -1;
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
  if (seenObserver) seenObserver.disconnect();
  timers.forEach(clearTimeout); timers.clear();
  release(); cancelAnimationFrame(holdRaf); holdRaf = 0;
  if (!accepted) { value = 0; paintArc(); }
  stopWater(); stopVideo(); closeSheet();
  document.body.classList.remove('in-code');
  if (window.visualViewport) window.visualViewport.removeEventListener('resize', fitKeyboard);
  kbTimers.forEach(clearTimeout); kbTimers = []; setPad('0px'); stopSweep(); if (passInView) passInView.disconnect();
}
W.onRoomEnter('code', () => {
  leave(); document.body.classList.add('in-code'); updateNickGlow();
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitKeyboard); playVideo(); avatars(); active = -1; struck.clear();
  known = W.seals.has(3);
  if (seal && known) arm();
  if (!window.IntersectionObserver) { items.forEach(li => li.classList.add('is-focus')); return; }
  const lineAt = (parseFloat(getComputedStyle(rail).top) || 58) + rail.offsetHeight + 70;
  observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting && inRoom() && scroller.scrollTop > 24) focusRule(Number(entry.target.dataset.i));
  }), { root: scroller, rootMargin: `-${Math.round(lineAt)}px 0px -${Math.max(0, Math.round(scroller.clientHeight - lineAt - 2))}px 0px` });
  items.forEach(li => observer.observe(li));
  // прочтение считаем по тому, что реально на экране, а не по линии фокуса шкалы
  seenObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    const li = entry.target;
    li.dataset.vis = entry.intersectionRatio >= .7 ? '1' : '';
    if (!li.dataset.vis || !inRoom()) return;
    if (li.classList.contains('is-critical')) li.classList.add('is-ember'); // пульс кромки один раз
    later(() => { if (li.dataset.vis && inRoom()) li.classList.add('is-read'); }, 1300);
  }), { root: scroller, threshold: [0, .7] });
  items.forEach(li => seenObserver.observe(li));
  scroller.scrollTop = 0; root.classList.remove('is-scrolled'); focusRule(0);
  ritual.classList.remove('is-leaving', 'is-slam', 'is-entering'); holdBtn.classList.remove('is-hit');
  if (accepted) showAccepted();
  if (accepted && passInView && !reduced.matches) passInView.observe(card);
});
W.onRoomLeave('code', leave);
scroller.addEventListener('scroll', () => {
  if (!inRoom()) return;
  const top = scroller.scrollTop <= 24;
  root.classList.toggle('is-scrolled', !top);
  if (top) focusRule(0);
}, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); stopWater(); video.pause(); } else if (inRoom()) playVideo(); });
})();
