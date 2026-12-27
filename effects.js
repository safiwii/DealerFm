(() => {
'use strict';
const TAU = Math.PI * 2, doc = document, root = doc.documentElement;
const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const $ = s => doc.querySelector(s);
const layers = [];
let opts = {}, started = false, raf = 0, last = 0;
let smoke, water, lamps, vinyl;

function sprite(w, h, paint) {
  const c = doc.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h); return c;
}
function blob(g, x, y, r, c0, c1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function layer(sel, draw, onSize) {
  const c = $(sel), x = c?.getContext('2d');
  if (!x) return null;
  const L = { c, x, w: 0, h: 0, vis: true };
  L.paint = dt => {
    if (!L.w) return;
    x.clearRect(0, 0, L.w, L.h); draw(L, x, last, dt); x.globalAlpha = 1;
  };
  L.size = () => {
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return;
    c.width = Math.round(w * d); c.height = Math.round(h * d);
    x.setTransform(d, 0, 0, d, 0, 0); L.w = w; L.h = h;
    onSize?.(L);
    L.paint(0);
  };
  layers.push(L); return L;
}
function emit(list, x, y, n, colors, speed, life) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), v = rnd(.3, 1) * speed;
    list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: life * rnd(.75, 1), c: colors[i % colors.length] });
  }
}
function sparks(g, list, dt) {
  const k = dt / 16.7, f = Math.pow(.955, k);
  g.lineWidth = 1;
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i];
    s.age += dt;
    if (s.age >= s.life) { list.splice(i, 1); continue; }
    s.vx *= f; s.vy *= f; s.x += s.vx * k; s.y += s.vy * k;
    g.globalAlpha = 1 - s.age / s.life; g.strokeStyle = s.c;
    g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 3 - .5, s.y - s.vy * 3); g.stroke();
  }
}

/* ---------- дым, прожекторы, пыль ---------- */
let puffSprites, beamSprites, flareAge = 1e9, liftAge = -1;
const puffs = [], dust = [], trail = [], clouds = [], flash = [];

function buildSmoke() {
  puffSprites = ['#0D2348', '#163B74', '#7CC4FF'].map(col => sprite(256, 256, g => {
    for (let i = 0; i < 6; i++) blob(g, 128 + rnd(-45, 45), 128 + rnd(-35, 35), rnd(45, 80), col + 'cc', col + '00');
  }));
  beamSprites = ['#7CC4FF', '#CFE6FF'].map(col => sprite(256, 512, g => {
    g.fillStyle = col + '18';
    for (let i = 0; i < 14; i++) {
      const top = 4 + i, bot = 124 - i * 8.5;
      g.beginPath(); g.moveTo(128 - top, 0); g.lineTo(128 + top, 0);
      g.lineTo(128 + bot, 512); g.lineTo(128 - bot, 512); g.fill();
    }
    const fade = g.createLinearGradient(0, 0, 0, 512);
    fade.addColorStop(0, '#000'); fade.addColorStop(1, '#0000');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = fade; g.fillRect(0, 0, 256, 512);
  }));
}
function seedSmoke(L) {
  if (puffs.length) return;
  const small = L.w < 768;
  for (let i = 0; i < (small ? 10 : 14); i++) puffs.push({
    x: rnd(0, L.w), y: rnd(L.h * .2, L.h), s: rnd(.7, 1.3) * clamp(L.w * .8, 280, 520),
    v: rnd(7, 16), p: rnd(0, TAU), i: i % 3, a: rnd(.03, .055)
  });
  for (let i = 0; i < (small ? 28 : 38); i++) dust.push({
    x: rnd(0, L.w), y: rnd(0, L.h), r: rnd(.55, 1.2), vx: rnd(-3, 9), vy: rnd(3, 14), p: rnd(0, TAU),
    petal: i % 5 === 0, glint: i % 9 === 4
  });
}
function drawSmoke(L, g, t, dt) {
  const { w, h } = L, s = dt / 1000, beams = [];
  for (let i = 0; i < 2; i++) {
    const ox = w * (i ? .88 : .12) + Math.sin(t * .00011 + i * 2.5) * w * .18;
    const ang = (i ? .42 : -.5) + Math.sin(t * .00008 + i) * .12;
    const bw = Math.max(w * .7, 320);
    beams.push({ ox, k: Math.tan(ang) });
    g.save(); g.translate(ox, -40); g.rotate(ang); g.globalAlpha = i ? .035 : .05;
    g.drawImage(beamSprites[i], -bw / 2, 0, bw, h * 1.15); g.restore();
  }
  for (const p of puffs) {
    p.x += p.v * s;
    if (p.x - p.s / 2 > w) p.x = -p.s / 2;
    const a = t * .00025 + p.p;
    const x = p.x + Math.cos(a) * 34, y = p.y + Math.sin(a) * 18 + Math.sin(p.x * .008 + p.p) * 30;
    g.save(); g.translate(x, y); g.rotate(Math.sin(a * .7) * .6);
    g.globalAlpha = p.a * clamp(Math.min(x + p.s / 2, w + p.s / 2 - x) / (p.s * .6));
    g.drawImage(puffSprites[p.i], -p.s / 2, -p.s * .3, p.s, p.s * .6); g.restore();
  }
  for (const p of dust) {
    p.x += (p.vx + Math.sin(t * .0008 + p.p) * 8) * s; p.y += p.vy * s;
    if (p.y > h + 6) { p.y = -6; p.x = rnd(0, w); }
    if (p.x > w + 6) p.x = -6; else if (p.x < -6) p.x = w + 6;
    const lit = beams.some(b => Math.abs(p.x - b.ox + b.k * p.y) < 20 + p.y * .18);
    g.fillStyle = '#F4F9FF';
    if (p.petal) {
      g.save(); g.translate(p.x, p.y); g.rotate(t * .0006 + p.p);
      g.globalAlpha = lit ? .3 : .16;
      g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(0, -3, 4, 0); g.quadraticCurveTo(0, 1.5, -4, 0);
      g.fill(); g.restore(); continue;
    }
    g.globalAlpha = lit ? .7 : .25;
    g.beginPath(); g.moveTo(p.x, p.y - p.r); g.lineTo(p.x + p.r * .7, p.y);
    g.lineTo(p.x, p.y + p.r); g.lineTo(p.x - p.r * .7, p.y); g.fill();
    if (p.glint) {
      g.globalAlpha *= Math.pow(Math.abs(Math.sin(t * .0012 + p.p)), 8);
      g.fillRect(p.x - 4, p.y - .4, 8, .8); g.fillRect(p.x - .4, p.y - 4, .8, 8);
    }
  }
  const soft = (list, spr, from, grow, alpha) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i];
      q.age += dt;
      const n = q.age / q.life;
      if (n >= 1) { list.splice(i, 1); continue; }
      const drag = Math.pow(.96, dt / 16.7);
      q.vx *= drag; q.vy *= drag; q.x += q.vx * dt / 16.7; q.y += q.vy * dt / 16.7;
      const size = from + grow * n;
      g.globalAlpha = alpha * (1 - n);
      g.drawImage(spr, q.x - size / 2, q.y - size / 2, size, size);
    }
  };
  soft(trail, puffSprites[2], 16, 70, .09);
  soft(clouds, puffSprites[1], 60, 240, .4);
  sparks(g, flash, dt);
  if (flareAge < 420) {
    const a = .28 * (1 - flareAge / 420), gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#7CC4FF00'); gr.addColorStop(.5, '#CFE6FF'); gr.addColorStop(1, '#7CC4FF00');
    g.fillStyle = gr; g.globalAlpha = a; g.fillRect(0, h / 2 - .75, w, 1.5);
    g.globalAlpha = a * .3; g.fillRect(w * .2, h / 2 - 4, w * .6, 8);
    flareAge += dt;
  }
  if (liftAge >= 0 && (liftAge += dt) > 1800) { liftAge = -1; L.c.style.zIndex = ''; }
}

/* ---------- вода ---------- */
const ripples = [];
const streaks = Array.from({ length: 30 }, (_, i) => ({
  top: i < 18, f: rnd(0, 1), off: rnd(-1, 1), w: rnd(18, 110), p: rnd(0, TAU), a: rnd(.035, .085)
}));
function drawWater({ w, h }, g, t, dt) {
  g.fillStyle = '#CFE6FF';
  for (const s of streaks) {
    const y = h * (s.top ? .06 + s.f * .4 : .72 + s.f * .26);
    const x = w * (s.top ? .74 : .5) + s.off * w * .16 + Math.sin(t * .0007 + s.p) * 16;
    g.globalAlpha = s.a * (.75 + .25 * Math.sin(t * .0011 + s.p * 2));
    g.fillRect(x - s.w / 2, y, s.w, 1);
  }
  g.strokeStyle = '#CFE6FF';
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.age += dt;
    if (r.age > 2300) { ripples.splice(i, 1); continue; }
    for (let j = 0; j < 3; j++) {
      const n = (r.age - j * 190) / 1900;
      if (n <= 0 || n >= 1) continue;
      const rad = (1 - (1 - n) ** 2) * r.r;
      g.globalAlpha = .32 * (1 - n) ** 2 * (1 - j * .25);
      g.lineWidth = 1.2 - j * .2;
      g.beginPath(); g.ellipse(r.x, r.y, rad, rad * .88, 0, 0, TAU); g.stroke();
    }
  }
}

/* ---------- фонарики ---------- */
let items = [], order = [], hover = null, lampArt;
const lampSparks = [], SCALES = [.9, .7, 1.06, .78, 1, .72, .86];
function buildLamps() {
  const body = (c0, c1, c2) => sprite(80, 100, g => {
    g.save(); g.beginPath(); g.ellipse(40, 50, 34, 40, 0, 0, TAU); g.clip();
    const gr = g.createRadialGradient(40, 58, 2, 40, 50, 44);
    gr.addColorStop(0, c0); gr.addColorStop(.5, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.fillRect(0, 0, 80, 100);
    g.strokeStyle = '#05080F55'; g.lineWidth = 1.5;
    for (let y = 16; y < 90; y += 11) { g.beginPath(); g.ellipse(40, y, 40, 6, 0, 0, Math.PI); g.stroke(); }
    g.restore(); g.fillStyle = '#05080F';
    g.fillRect(27, 7, 26, 8); g.fillRect(27, 85, 26, 8);
  });
  const glow = col => sprite(128, 128, g => blob(g, 64, 64, 64, col + '55', col + '00'));
  lampArt = {
    warm: { body: body('#FFE2B0', '#F5B971', '#9C5620'), glow: glow('#F5B971'), line: '#F5B971' },
    ice: { body: body('#F4F9FF', '#7CC4FF', '#163B74'), glow: glow('#7CC4FF'), line: '#7CC4FF' }
  };
  items = (window.DEALER_DATA?.unions || []).map(u => ({ u }));
  items.splice(Math.min(4, items.length), 0, { ice: true });
}
function makeTags() {
  if (!lamps) return;
  const m = lamps.x;
  for (const it of items) {
    if (it.ice || !it.s) continue;
    const font = `500 ${(10 + clamp((it.s - .7) * 4.2, 0, 1.5)).toFixed(1)}px Manrope, sans-serif`;
    m.font = font;
    const tw = Math.ceil(m.measureText(it.u.name).width) + 18;
    it.tw = tw;
    it.tag = sprite(tw * 2, 40, g => {
      g.scale(2, 2); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#000'; g.shadowBlur = 8; g.fillStyle = '#F4F9FF';
      g.fillText(it.u.name, tw / 2, 10); g.fillText(it.u.name, tw / 2, 10);
    });
  }
}
function layoutLamps(L) {
  const cols = L.w < 480 ? 3 : clamp(Math.floor(L.w / 190), 3, 7);
  if (cols === L.cols) return;
  L.cols = cols;
  const per = Math.ceil(items.length / cols);
  const iceLane = items.findIndex(i => i.ice) % cols;
  items.forEach((it, i) => {
    it.lane = i % cols;
    it.s = SCALES[it.lane % SCALES.length];
    it.speed = (9 + 14 * it.s) * (it.lane === iceLane ? .75 : 1);
    it.u01 = (Math.floor(i / cols) + (it.lane % 3) / 3 + .1) / per % 1;
    it.j = rnd(-.05, .05) * L.w / cols;
    it.p = rnd(0, TAU);
  });
  order = [...items].sort((a, b) => a.s - b.s);
  makeTags();
}
function drawLamps(L, g, t, dt) {
  const { w, h } = L, len = h + 180;
  blob(g, w / 2, h * .74, Math.max(w * .75, 260), '#163B7455', '#163B7400');
  const shade = (y0, y1, a, b) => {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0);
  };
  shade(0, h * .3, '#05080Fdd', '#05080F00');
  shade(h * .85, h, '#05080F00', '#05080Fee');
  for (const it of order) {
    it.u01 = (it.u01 + it.speed * dt / 1000 / len) % 1;
    it.y = h + 90 - it.u01 * len;
    it.x = (it.lane + .5) * w / L.cols + it.j + (h / 2 - it.y) * (w < 480 ? .07 : .18);
    const { x, y, s } = it, art = lampArt[it.ice ? 'ice' : 'warm'], hot = hover === it;
    const a = clamp((y - 60) / 240, .2, 1) * clamp(.5 + s * .48);
    const fl = 1 + .1 * Math.sin(t * .004 + it.p) + .05 * Math.sin(t * .011 + it.p * 2);
    const gs = 130 * s * (hot ? 1.25 : 1);
    g.globalAlpha = a * clamp(fl * (hot ? 1 : .8));
    g.drawImage(art.glow, x - gs / 2, y - gs / 2, gs, gs);
    g.globalAlpha = a; g.drawImage(art.body, x - 20 * s, y - 25 * s, 40 * s, 50 * s);
    g.globalAlpha = a * clamp((fl - .85) * 2.5);
    g.drawImage(art.glow, x - 20 * s, y - 16 * s, 40 * s, 40 * s);
    g.globalAlpha = a * .8; g.strokeStyle = art.line; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y + 22 * s);
    g.quadraticCurveTo(x, y + 30 * s, x + Math.sin(t * .0013 + it.p) * 3, y + 38 * s); g.stroke();
    g.globalAlpha = a;
    if (it.tag) g.drawImage(it.tag, x - it.tw / 2, y + 39 * s, it.tw, 20);
  }
  sparks(g, lampSparks, dt);
}
function hit(cx, cy) {
  const r = lamps.c.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
  for (let i = order.length - 1; i >= 0; i--) {
    const it = order[i], s = it.s;
    const half = Math.max(20 * s, (it.tw || 0) / 2 - 8) + 16;
    if (Math.abs(px - it.x) <= half && py >= it.y - 25 * s - 16 && py <= it.y + 39 * s + 36) return it;
  }
  return null;
}
function bindLamps() {
  const c = lamps.c;
  let down = null;
  c.style.touchAction = 'pan-y';
  c.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });
  c.addEventListener('pointercancel', () => { down = null; });
  c.addEventListener('pointerup', e => {
    const d = down; down = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) >= 10 || performance.now() - d.t >= 500) return;
    const it = hit(e.clientX, e.clientY);
    if (!it) return;
    if (!reduced) emit(lampSparks, it.x, it.y, it.ice ? 18 : 12,
      it.ice ? ['#7CC4FF', '#E6F4FF'] : ['#F5B971', '#FFE2B0'], 4, 900);
    if (it.ice) opts.onSecretLantern?.();
    else opts.onUnionSelect?.(it.u, e.clientX, e.clientY);
  });
  const setHover = it => {
    if (it === hover) return;
    hover = it; c.style.cursor = it ? 'pointer' : 'default';
    if (reduced) lamps.paint(0);
  };
  c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') setHover(hit(e.clientX, e.clientY)); }, { passive: true });
  c.addEventListener('pointerleave', () => setHover(null));
}

/* ---------- винил, 94 BPM ---------- */
let playing = false, level = 0, hue = 208, hueTo = 208, cssHue = '';
function drawVinyl(L, g, t, dt) {
  const goal = playing ? 1 : 0;
  level = reduced ? goal : level + (goal - level) * Math.min(1, dt * .003);
  hue = reduced ? hueTo : (hue + (((hueTo - hue + 540) % 360) - 180) * Math.min(1, dt * .0025) + 360) % 360;
  const beat = (t % (60000 / 94)) / (60000 / 94);
  const pulse = reduced ? 0 : beat < .08 ? beat / .08 : Math.exp(-(beat - .08) * 7);
  const base = L.R + 10 + Math.sin(t * .0015) * 2 * (1 - level) + level * pulse * 3.5;
  const amp = level * (2.2 + 1.6 * pulse);
  const ring = (off, phase, lw, alpha) => {
    g.beginPath();
    for (let i = 0; i <= 96; i++) {
      const a = i / 96 * TAU;
      const r = base + off + amp * (.6 * Math.sin(a * 5 + t * .002 + phase) + .4 * Math.sin(a * 9 - t * .0031 + phase));
      g[i ? 'lineTo' : 'moveTo'](L.w / 2 + Math.cos(a) * r, L.h / 2 + Math.sin(a) * r);
    }
    g.closePath(); g.lineWidth = lw; g.strokeStyle = `hsla(${hue},82%,72%,${alpha})`; g.stroke();
  };
  ring(0, 0, .8 + .35 * level, .22 + .38 * level + .15 * level * pulse);
  if (level > .02) ring(3, 1.7, .7, .25 * level);
}
function readHue() {
  const v = getComputedStyle(root).getPropertyValue('--track-hue').trim();
  if (v && v !== cssHue) { cssHue = v; setVinylHue(parseFloat(v)); }
}

/* ---------- параллакс ---------- */
let plx = [], mx = 0, my = 0, gx = 0, gy = 0, fine = false, canTranslate = true;
function initParallax() {
  if (reduced) return;
  plx = [...doc.querySelectorAll('[data-parallax]')].map(el => ({ el, d: parseFloat(el.dataset.depth) || .3, x: 0, y: 0 }));
  fine = !!window.matchMedia?.('(pointer: fine)').matches;
  canTranslate = !!window.CSS?.supports?.('translate', '1px 1px');
  const D = window.DeviceOrientationEvent;
  if (!fine && D && typeof D.requestPermission !== 'function') {
    window.addEventListener('deviceorientation', e => {
      gx = clamp((e.gamma || 0) / 30, -1, 1);
      gy = e.beta == null ? 0 : clamp((e.beta - 45) / 30, -1, 1);
    }, { passive: true });
  }
}
function moveParallax(dt) {
  const k = 1 - Math.pow(.94, dt / 16.7);
  const tx = fine ? mx : gx, ty = fine ? my : clamp(gy - window.scrollY / window.innerHeight, -1, 1);
  for (const p of plx) {
    const dx = (tx * 26 * p.d - p.x) * k, dy = (ty * 26 * p.d - p.y) * k;
    if (Math.abs(dx) + Math.abs(dy) < .02) continue;
    p.x += dx; p.y += dy;
    if (canTranslate) p.el.style.translate = `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`;
    else p.el.style.transform = `translate(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px)`;
  }
}

/* ---------- цикл и API ---------- */
function tick(now) {
  raf = requestAnimationFrame(tick);
  const dt = Math.min(now - last, 50);
  last = now;
  moveParallax(dt);
  for (const L of layers) if (L.vis) L.paint(dt);
}
function start() {
  if (raf || reduced || doc.hidden) return;
  last = performance.now(); raf = requestAnimationFrame(tick);
}
function init(options = {}) {
  opts = options;
  if (started) return;
  started = true;
  buildSmoke(); buildLamps();
  smoke = layer('#smoke-canvas', drawSmoke, seedSmoke);
  water = layer('#water-canvas', drawWater);
  lamps = layer('#lanterns-canvas', drawLamps, layoutLamps);
  vinyl = layer('#vinyl-wave-canvas', drawVinyl, L => { L.R = ($('.vinyl-disc')?.offsetWidth || 224) / 2; });
  initParallax(); readHue();
  new MutationObserver(readHue).observe(root, { attributes: true, attributeFilter: ['style'] });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const L = layers.find(l => l.c === e.target);
      if (L) L.vis = e.isIntersecting;
    }), { threshold: .05 });
    layers.filter(L => L !== smoke).forEach(L => io.observe(L.c));
  }
  layers.forEach(L => L.size());
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(es => es.forEach(e => {
      const L = layers.find(l => l.c === e.target);
      if (L && (L.c.clientWidth !== L.w || L.c.clientHeight !== L.h)) L.size();
    }));
    layers.forEach(L => ro.observe(L.c));
  } else {
    let timer = 0;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => layers.forEach(L => L.size()), 150); });
  }

  if (lamps) bindLamps();
  const fonts = doc.fonts;
  if (fonts) Promise.all([fonts.load('500 11px Manrope'), fonts.load('400 10px "JetBrains Mono"'), fonts.ready])
    .then(() => { makeTags(); lamps?.paint(0); }).catch(() => {});

  const rules = $('#rules');
  let lastRipple = 0, lastTrail = 0;
  rules?.addEventListener('pointerdown', e => addRipple(e.clientX, e.clientY, 1), { passive: true });
  rules?.addEventListener('pointermove', e => {
    if (e.timeStamp - lastRipple < 160) return;
    lastRipple = e.timeStamp; addRipple(e.clientX, e.clientY, .45);
  }, { passive: true });
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { mx = e.clientX / window.innerWidth * 2 - 1; my = e.clientY / window.innerHeight * 2 - 1; }
    if (reduced || e.timeStamp - lastTrail < 45) return;
    lastTrail = e.timeStamp;
    trail.push({ x: e.clientX, y: e.clientY, vx: rnd(-.3, .3), vy: rnd(-.6, -.1), age: 0, life: rnd(700, 1000) });
    if (trail.length > 18) trail.shift();
  }, { passive: true });
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) { cancelAnimationFrame(raf); raf = 0; } else start();
  });
  start();
}
function burstOutward() {
  if (!smoke || reduced) return;
  const x = smoke.w / 2, y = smoke.h / 2;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, v = rnd(2.5, 6);
    clouds.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rnd(1300, 1800) });
  }
  emit(flash, x, y, 36, ['#F4F9FF', '#7CC4FF', '#CFE6FF'], 11, 1750);
  flareAge = 0; liftAge = 0;
  smoke.c.style.zIndex = '86'; // на время всплеска поверх тающего пролога
}
function addRipple(clientX, clientY, strength = 1) {
  if (!water || reduced) return;
  const r = water.c.getBoundingClientRect();
  ripples.push({ x: clientX - r.left, y: clientY - r.top, r: rnd(140, 185) * strength, age: 0 });
  if (ripples.length > 10) ripples.shift();
}
function setVinylPlaying(value) {
  playing = !!value;
  if (reduced) vinyl?.paint(0);
}
function setVinylHue(value) {
  if (!Number.isFinite(+value)) return;
  hueTo = ((+value % 360) + 360) % 360;
  if (reduced) vinyl?.paint(0);
}

window.DealerEffects = { init, burstOutward, addRipple, setVinylPlaying, setVinylHue };
})();
