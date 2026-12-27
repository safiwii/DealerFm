/* DEALER FAMILY · fx: луч, дым, пыльца, параллакс */
(() => {
'use strict';
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = v => Math.max(-1, Math.min(1, v));
const MODES = { prologue: [.6, .5], hall: [1, 1], inner: [.35, .25] };
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, last = 0, inited = false;
let goal = MODES.prologue, smoke = goal[0], light = goal[1], flare = null, lastTrail = 0, beta0 = null;
let puffs = [], motes = [], trail = [], sparks = [], layers = [], sprites = [], beam;
const par = { x: 0, y: 0, tx: 0, ty: 0 };

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function makeSprite(rgb) {
  const c = canvas(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.5, `rgba(${rgb},.42)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c;
}
function makeBeam() {
  const c = canvas(256, 512), g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 512);
  v.addColorStop(0, 'rgba(200,220,255,1)'); v.addColorStop(1, 'rgba(29,78,216,0)');
  g.fillStyle = v; g.globalAlpha = .1;
  for (let i = 1; i <= 10; i++) {
    g.beginPath(); g.moveTo(125, 0); g.lineTo(131, 0); g.lineTo(128 + i * 12.8, 512); g.lineTo(128 - i * 12.8, 512); g.fill();
  }
  return c;
}
function seed() {
  const small = W < 700;
  puffs = Array.from({ length: small ? 10 : 14 }, (_, i) => ({
    x: rnd(0, W), y: rnd(.35, 1.05) * H, r: rnd(.18, .34) * Math.max(W, H),
    v: rnd(4, 14) * (i % 2 ? 1 : -1), p: rnd(0, 6.28), a: rnd(.02, .05), s: i % 3
  }));
  motes = Array.from({ length: small ? 25 : 34 }, (_, i) => ({
    x: rnd(0, W), y: rnd(0, H), petal: i % 5 === 0, s: rnd(.6, 1.5), vx: rnd(-6, 6), vy: rnd(3, 11), p: rnd(0, 6.28)
  }));
}
function resize() {
  const box = cv.getBoundingClientRect(), w = box.width || innerWidth, h = box.height || innerHeight;
  const reseed = !puffs.length || Math.abs(w - W) > 80;
  W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  if (reseed) seed();
  if (reduced.matches) draw(0, 0);
}
function blob(sprite, x, y, r, a) { ctx.globalAlpha = a; ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2); }

function draw(t, dt) {
  const k = dt ? Math.min(1, dt * 3) : 1;
  smoke += (goal[0] - smoke) * k; light += (goal[1] - light) * k;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);

  ctx.globalCompositeOperation = 'lighter';
  [[.84, .38, .15, 0], [.08, -.34, .11, 2.4]].forEach(([x, angle, swing, ph]) => {
    ctx.save(); ctx.translate(W * x, -30); ctx.rotate(angle + Math.sin(t * .00012 + ph) * swing);
    ctx.globalAlpha = (.062 + Math.sin(t * .0004 + ph) * .022) * light;
    const wide = Math.max(180, W * .42); ctx.drawImage(beam, -wide / 2, 0, wide, H * 1.2); ctx.restore();
  });

  ctx.globalCompositeOperation = 'source-over';
  puffs.forEach(p => {
    p.x += p.v * dt;
    if (p.x > W + p.r) p.x = -p.r; else if (p.x < -p.r) p.x = W + p.r;
    blob(sprites[p.s], p.x + Math.cos(t * .00017 + p.p) * 24, p.y + Math.sin(t * .00023 + p.p) * 32, p.r, p.a * smoke);
  });

  motes.forEach(m => {
    m.x = (m.x + (m.vx + Math.sin(t * .0006 + m.p) * 5) * dt + W) % W;
    m.y = (m.y + m.vy * (m.petal ? 1.8 : 1) * dt) % H;
    ctx.globalAlpha = (.25 + .3 * Math.abs(Math.sin(t * .0009 + m.p))) * light;
    ctx.fillStyle = '#C8D9EC'; ctx.beginPath();
    if (m.petal) ctx.ellipse(m.x, m.y, m.s * 3.2, m.s, m.p + t * .0005, 0, 6.29);
    else ctx.arc(m.x, m.y, m.s * .8, 0, 6.29);
    ctx.fill();
  });

  trail = trail.filter(p => (p.life -= dt * 1.1) > 0);
  trail.forEach(p => { p.y -= 14 * dt; blob(sprites[2], p.x, p.y, 16 + (1 - p.life) * 36, .09 * p.life); });

  const friction = Math.pow(.92, dt * 60);
  sparks = sparks.filter(s => (s.life -= dt / s.ttl) > 0);
  sparks.forEach(s => {
    s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= friction; s.vy *= friction;
    if (s.mist) return blob(sprites[s.sprite], s.x, s.y, 40 + (1 - s.life) * 110, .08 * s.life);
    ctx.globalAlpha = s.life * .85; ctx.strokeStyle = '#BFE1FF'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .035, s.y - s.vy * .035); ctx.stroke();
  });

  if (flare) {
    const q = (performance.now() - flare.at) / 420;
    if (q >= 1) flare = null;
    else {
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, 'rgba(124,196,255,0)'); g.addColorStop(.5, '#F4F8FF'); g.addColorStop(1, 'rgba(124,196,255,0)');
      ctx.fillStyle = g; ctx.globalAlpha = .3 * (1 - q); ctx.fillRect(0, H * flare.y - 1, W, 2);
      ctx.globalAlpha = .08 * (1 - q); ctx.fillRect(0, H * flare.y - 12, W, 24);
    }
  }
  ctx.globalAlpha = 1;
}
function frame(t) {
  const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t;
  draw(t, dt);
  par.x += (par.tx - par.x) * .06; par.y += (par.ty - par.y) * .06;
  layers.forEach(el => {
    const d = parseFloat(el.dataset.depth) || .2;
    el.style.translate = `${(par.x * d * 24).toFixed(2)}px ${(par.y * d * 18).toFixed(2)}px`;
  });
  raf = requestAnimationFrame(frame);
}
function run() {
  cancelAnimationFrame(raf); raf = 0;
  if (!ctx || document.hidden) return;
  if (reduced.matches) { trail = []; sparks = []; flare = null; layers.forEach(el => { el.style.translate = ''; }); draw(0, 0); return; }
  last = performance.now(); raf = requestAnimationFrame(frame);
}
function onPointer(e) {
  if (reduced.matches) return;
  if (e.pointerType === 'mouse') { par.tx = clamp(e.clientX / W * 2 - 1); par.ty = clamp(e.clientY / H * 2 - 1); }
  const now = performance.now();
  if (now - lastTrail < 45) return;
  lastTrail = now; trail.push({ x: e.clientX, y: e.clientY, life: 1 });
  if (trail.length > 16) trail.shift();
}
function onTilt(e) {
  if (e.gamma == null || e.beta == null) return;
  if (beta0 === null) beta0 = e.beta;
  par.tx = clamp(e.gamma / 25); par.ty = clamp((e.beta - beta0) / 25);
}
function init() {
  if (inited) return;
  cv = document.getElementById('fx-canvas');
  ctx = cv && cv.getContext('2d');
  if (!ctx) return;
  inited = true;
  sprites = ['14,38,80', '25,63,128', '124,196,255'].map(makeSprite); beam = makeBeam();
  layers = [...document.querySelectorAll('[data-parallax]')];
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(cv); else window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('deviceorientation', onTilt, { passive: true });
  document.addEventListener('visibilitychange', run);
  if (reduced.addEventListener) reduced.addEventListener('change', run); else reduced.addListener(run);
  run();
}
function setIntensity(mode) {
  goal = MODES[mode] || MODES.hall;
  layers = [...document.querySelectorAll('[data-parallax]')];
  if (ctx && reduced.matches) draw(0, 0);
}
function burstOutward() {
  if (!ctx || reduced.matches) return;
  const push = (speed, extra) => {
    const a = rnd(0, 6.283), v = rnd(speed[0], speed[1]);
    sparks.push({ x: W / 2, y: H * .44, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, ttl: rnd(.7, 1.3), ...extra });
  };
  const n = 32 + Math.floor(rnd(0, 11));
  for (let i = 0; i < n; i++) push([180, 640]);
  for (let i = 0; i < 9; i++) push([80, 320], { mist: true, sprite: 1 + i % 2 });
  flare = { at: performance.now(), y: .5 };
}
function flashSeam() { if (ctx && !reduced.matches) flare = { at: performance.now(), y: .5 }; }

window.DealerFX = { init, setIntensity, burstOutward, flashSeam };
})();
