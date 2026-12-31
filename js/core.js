/* DEALER FAMILY · core: видео, звук, пролог, роутер, печати */
(() => {
'use strict';
const D = window.DEALER_DATA || {};
const FX = window.DealerFX || { init() {}, setIntensity() {}, burstOutward() {}, flashSeam() {} };
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const ROOMS = ['hall', 'dossier', 'code', 'alliance', 'lounge', 'vault'];
const video = $('#bg-video'), stage = $('#bg-stage'), prologue = $('#prologue'), sealBtn = $('#seal-hold-btn');
const ring = $('.seal-progress-ring'), hud = $('#hud'), shoji = $('#shoji-transition'), viewport = $('#rooms-viewport');
const soundBtn = $('#sound-toggle'), toastEl = $('#toast');
const tg = () => window.Telegram && window.Telegram.WebApp;
let entered = false, current = 'hall';

/* высота */
let vhRaf = 0;
function setVh() {
  cancelAnimationFrame(vhRaf);
  vhRaf = requestAnimationFrame(() => {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    root.style.setProperty('--app-vh', h * .01 + 'px');
    root.style.setProperty('--screen-h', h + 'px'); // перекрывает 100dvh из CSS
  });
}

/* видео */
const videoFallback = () => stage.classList.add('is-video-fallback');
function playVideo() {
  if (!video || document.hidden) return;
  const p = video.play();
  if (p) p.catch(() => {});
}
function initVideo() {
  if (!video) return videoFallback();
  video.muted = video.defaultMuted = video.playsInline = true;
  video.addEventListener('error', videoFallback);
  video.addEventListener('playing', () => stage.classList.remove('is-video-fallback'));
  if (video.error || video.networkState === 3) videoFallback();
  setTimeout(() => { if (video.readyState === 0 && video.paused) videoFallback(); }, 2500);
  prologue.addEventListener('pointerup', playVideo);
  playVideo();
}

/* звук */
let ac = null, master, duckGain, noise, ambient = false, muted = false, ducked = false, nextBeat = 0, tension = null, duckLevel = 1;
const resume = () => { if (ac && ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); };
function ensureAudio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ac = new AC(); } catch (e) { return null; }
    const comp = ac.createDynamicsCompressor();
    [['threshold', -14], ['knee', 18], ['ratio', 4], ['attack', .005], ['release', .12]].forEach(([k, v]) => { comp[k].value = v; });
    master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(comp); comp.connect(ac.destination);
    duckGain = ac.createGain(); duckGain.gain.value = ducked ? 0 : duckLevel; duckGain.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  resume();
  return ac;
}
const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
function filter(type, f, to) { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.connect(to); return n; }
function osc(type, f, to) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); return o; }
function voice(src, env, t, dur, peak, out, offset, rise = .012) {
  const end = t + Math.max(dur, .06);
  env.gain.setValueAtTime(.0001, t);
  env.gain.linearRampToValueAtTime(peak, t + rise);
  env.gain.exponentialRampToValueAtTime(.0001, end);
  env.connect(out);
  src.onended = () => { src.disconnect(); env.disconnect(); };
  src.start(t, offset); src.stop(end + .03);
}
function tone(f, dur, peak, type = 'sine', to = f, at = 0, out = master, rise) {
  const t = ac.currentTime + at, env = gain(0), o = osc(type, f, env);
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  voice(o, env, t, dur, peak, out, 0, rise);
  return o;
}
function hiss(dur, peak, type, f, to = f, at = 0, out = master) {
  const t = ac.currentTime + at, env = gain(0), src = ac.createBufferSource(), flt = filter(type, f, env);
  src.buffer = noise; src.connect(flt);
  flt.frequency.setValueAtTime(f, t); flt.frequency.exponentialRampToValueAtTime(to, t + dur);
  voice(src, env, t, dur, peak, out, Math.random() * .5);
  return src;
}
let bedDip = null, swish = null;
function playShoji() {
  const t = ac.currentTime;
  let wait = 0;
  if (swish && t < swish.end) { // гасим предыдущую дверь за 40ms
    const p = swish.bus.gain;
    p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(0, t + .04);
    swish.nodes.forEach(n => { try { n.stop(t + .045); } catch (e) { /* уже остановлен */ } });
    wait = .04;
  }
  const bus = gain(1, master);
  const nodes = [
    hiss(.3, .12, 'bandpass', 700, 2400, wait, bus),
    tone(95, .2, .32, 'sine', 55, wait + .27, bus),
    hiss(.06, .1, 'lowpass', 500, 300, wait + .28, bus)
  ];
  swish = { bus, nodes, end: t + wait + .55 };
  setTimeout(() => bus.disconnect(), 1200);
  if (bedDip) {
    const p = bedDip.gain;
    p.cancelScheduledValues(t); p.setValueAtTime(p.value, t);
    p.linearRampToValueAtTime(.77, t + .04); p.setValueAtTime(.77, t + .35); p.linearRampToValueAtTime(1, t + .5);
  }
}
const SFX = {
  open() { tone(90, 1.1, .6, 'sine', 34); tone(1480, 1.4, .04, 'triangle', 1460, .05); tone(2217, 1.2, .025, 'sine', 2200, .08); hiss(1.2, .05, 'highpass', 2500, 6000, .05); },
  shoji() { playShoji(); },
  click() { hiss(.025, .18, 'highpass', 2800); },
  card() { hiss(.07, .25, 'bandpass', 3600, 1600); },
  water() { tone(220, .35, .25, 'sine', 70); },
  lantern() { tone(620, .14, .12, 'triangle', 600); tone(1240, .09, .05); },
  vinyl() { hiss(.012, .3, 'bandpass', 2200); },
  seal() { tone(1046.5, 1.3, .12); tone(1568, 1.1, .07, 'sine', 1568, .03); },
  slam() { tone(105, .22, .7, 'sine', 42, 0, master, .004); hiss(.06, .22, 'lowpass', 550, 420); },
  stamp() { tone(76, .14, .34, 'sine', 44); hiss(.06, .025, 'bandpass', 1100); },
  drop() { tone(620, .06, .04, 'sine', 380); },
  seat() { tone(58, .9, .4, 'sine', 44); tone(110, .8, .07, 'triangle', 108); tone(164.8, .8, .045, 'sine', 164, .05); }
};
function playSfx(name) { if (ac && !muted && SFX[name]) SFX[name](); }
function setHoldTension(v, base = 46, rise = 12) {
  if (!ac || (!tension && v <= 0)) return;
  if (!tension) {
    const g = gain(0, master), f = filter('lowpass', 60, g), o = osc('sawtooth', 46, f);
    o.onended = () => { o.disconnect(); f.disconnect(); g.disconnect(); };
    o.start(); tension = { o, f, g };
  }
  const t = ac.currentTime, x = tension;
  x.g.gain.setTargetAtTime(muted ? 0 : v * .16, t, .06);
  x.f.frequency.setTargetAtTime(60 + v * 240, t, .06);
  x.o.frequency.setTargetAtTime(base + v * rise, t, .1);
  if (v <= 0) { x.o.stop(t + .35); tension = null; }
}
function startAmbient() {
  if (muted || !ensureAudio() || ambient) return;
  ambient = true;
  bedDip = gain(1, duckGain); // отдельный узел: не спорит с duckAmbient
  const bed = gain(0, bedDip), t = ac.currentTime;
  bed.gain.setValueAtTime(0, t); bed.gain.linearRampToValueAtTime(1, t + 3);
  const pad = filter('lowpass', 260, bed);
  const depth = gain(90); depth.connect(pad.frequency); osc('sine', .05, depth).start();
  [110, 130.81, 164.81].forEach(f => [-7, 7].forEach(cents => {
    const o = osc('sawtooth', f, gain(.018, pad)); o.detune.value = cents; o.start();
  }));
  const ice = ac.createBufferSource(); ice.buffer = noise; ice.loop = true;
  ice.connect(filter('highpass', 3500, gain(.006, bed))); ice.start();
  const sub = filter('lowpass', 110, bed);
  nextBeat = t + .1;
  setInterval(() => { // один интервал на всю жизнь страницы
    if (ac.state !== 'running' || muted || ducked) return;
    if (nextBeat < ac.currentTime) nextBeat = ac.currentTime + .05;
    for (; nextBeat < ac.currentTime + .25; nextBeat += 60 / 94) {
      const at = nextBeat - ac.currentTime;
      tone(56, .45, .5, 'sine', 48, at, sub);
      tone(108, .28, .22, 'triangle', 96, at, sub); // тёплый обертон для динамиков
    }
  }, 100);
}
function updateSoundUI() {
  const on = !muted && ambient;
  soundBtn.classList.toggle('is-playing', on);
  soundBtn.classList.toggle('is-muted', !on);
  soundBtn.setAttribute('aria-pressed', String(on));
}
function setMuted(v) {
  muted = v;
  if (!v) { ensureAudio(); startAmbient(); }
  if (ac) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(v ? 0 : 1, ac.currentTime, .12); }
  updateSoundUI();
  return muted;
}
const toggleMute = () => setMuted(ambient ? !muted : false);
const unlockAndStart = () => setMuted(false);
function duckAmbient(v) {
  ducked = !!v;
  if (!ac) return;
  const p = duckGain.gain, t = ac.currentTime;
  p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(ducked ? 0 : duckLevel, t + .4);
}
function setAmbientDuck(level) { duckLevel = level; duckAmbient(ducked); }

/* утилиты и тост */
function normalizeUrl(value) {
  let s = String(value == null ? '' : value).trim();
  if (/^t\.me\//i.test(s)) s = 'https://' + s;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (e) { return ''; }
}
const escapeHtml = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const setScrollLock = lock => $$('.room, .room-scroll').forEach(el => { el.style.overflowY = lock ? 'hidden' : ''; });
function triggerHaptic(pattern = 20) {
  try {
    const app = tg();
    if (app && app.HapticFeedback && app.platform !== 'unknown') app.HapticFeedback.impactOccurred('light');
    else if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(pattern);
  } catch (e) { /* вибрация недоступна */ }
}
const formatTime = s => { s = Math.max(0, Math.floor(s) || 0); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
let toastTimer = 0;
function toast(text, ms = 2600) {
  clearTimeout(toastTimer);
  toastEl.textContent = text; toastEl.classList.add('is-visible');
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), ms);
}

/* печати */
const SEALS = 'dealer_seals_v1', ARCHIVE = 'dealer_archive_unlocked_v1';
const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* приватный режим */ } };
const found = new Set();
try { JSON.parse(read(SEALS) || '[]').forEach(n => { if ([1, 2, 3, 4, 5].includes(n)) found.add(n); }); } catch (e) { /* битые данные */ }
let archive = read(ARCHIVE) === '1', flashTimer = 0;
function renderSeals() {
  $$('[data-seals-count], [data-vault-mini]').forEach(el => { el.textContent = `${found.size}/5`; });
  $$('[data-vault-dots]').forEach(box => [...box.children].forEach((dot, i) => dot.classList.toggle('is-on', i < found.size)));
  $$('.portal-card[data-go-room="vault"]').forEach(el => el.setAttribute('aria-label', `Сейф: найдено ${found.size} из 5`));
  $$('.secret-seal[data-seal]').forEach(el => el.classList.toggle('is-found', found.has(Number(el.dataset.seal))));
}
function unlockArchive(announce) {
  const first = !archive;
  archive = true; write(ARCHIVE, '1');
  if (!first) return;
  document.dispatchEvent(new CustomEvent('dealer:archive'));
  if (announce) setTimeout(() => toast('Архив открыт'), 2000);
}
function collect(n, node) {
  n = Number(n);
  if (![1, 2, 3, 4, 5].includes(n)) return false;
  if (found.has(n)) {
    if (node && node.animate) node.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 350);
    return false;
  }
  found.add(n); write(SEALS, JSON.stringify([...found])); renderSeals();
  const badge = $('#hud-seals');
  clearTimeout(flashTimer); badge.classList.remove('is-flash'); void badge.offsetWidth; badge.classList.add('is-flash');
  flashTimer = setTimeout(() => badge.classList.remove('is-flash'), 900);
  playSfx('seal'); triggerHaptic([15, 25, 15]); toast(`Найдена печать ${found.size}/5`);
  if (found.size === 5) unlockArchive(true);
  return true;
}

/* роутер */
const hooks = { enter: {}, leave: {} };
function hook(kind, id, cb) {
  const set = hooks[kind][id] || (hooks[kind][id] = new Set());
  set.add(cb);
  return () => set.delete(cb);
}
const emit = (kind, id) => (hooks[kind][id] || []).forEach(cb => { try { cb(id); } catch (e) { console.error(e); } });
const roomFromHash = () => { const id = location.hash.slice(1); return ROOMS.includes(id) ? id : 'hall'; };
const bare = () => location.pathname + location.search;
const code = id => (D.rooms && D.rooms[id] && D.rooms[id].code) || id.toUpperCase();
function syncHistory(id) {
  try {
    const pushed = history.state && history.state.dealer;
    if (id === 'hall') { if (pushed) history.back(); else history.replaceState(null, '', bare()); }
    else if (current === 'hall') history.pushState({ dealer: true }, '', '#' + id);
    else history.replaceState(history.state, '', '#' + id);
  } catch (e) { /* history недоступна (file://) */ }
}
function swap(id) {
  const inner = id !== 'hall';
  emit('leave', current);
  current = id;
  $$('.room').forEach(room => {
    const on = room.dataset.room === id;
    room.classList.toggle('is-active', on);
    room.setAttribute('aria-hidden', String(!on));
    if (on) { room.scrollTop = 0; const s = room.querySelector('.room-scroll'); if (s) s.scrollTop = 0; }
  });
  document.body.classList.toggle('is-inner-room', inner);
  FX.setIntensity(inner ? 'inner' : 'hall');
  $('#hud-back').hidden = !inner; $('#hud-brand').hidden = inner;
  const label = $('#hud-room-code'); label.hidden = !inner; label.textContent = code(id);
  const app = tg();
  if (app && app.BackButton) app.BackButton[inner ? 'show' : 'hide']();
  emit('enter', id);
  renderSeals();
}
let busy = false, pending = null;
function goTo(id, opts = {}) {
  if (!entered || !ROOMS.includes(id)) return false;
  if (busy) { pending = { id, opts }; return true; }
  if (id === current) return false;
  if (!opts.skipHash) syncHistory(id);
  if (opts.instant) { swap(id); return true; }
  busy = true;
  const label = $('.shoji-label'), timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  let swapped = false, opened = false;
  const change = () => { if (!swapped) { swapped = true; swap(id); } };
  const open = () => {
    if (opened) return;
    opened = true;
    try { change(); } finally {
      shoji.classList.remove('is-closed', 'is-labeled', 'is-flaring');
      $('#room-' + id).classList.add('is-entering');
    }
  };
  const finish = () => {
    if (!busy) return;
    timers.forEach(clearTimeout);
    open();
    $$('.room.is-entering').forEach(r => r.classList.remove('is-entering'));
    busy = false;
    const next = pending; pending = null;
    if (next) goTo(next.id, next.opts);
  };
  later(finish, 1600); // страховка
  playSfx('shoji');
  label.textContent = code(id);
  shoji.classList.add('is-closed');
  // каждый шаг отсчитывается от предыдущего, чтобы лаг не менял порядок
  later(() => {
    shoji.classList.add('is-flaring', 'is-labeled');
    change();
    later(() => {
      shoji.classList.remove('is-flaring', 'is-labeled');
      later(() => { open(); later(finish, 520); }, 140);
    }, 320);
  }, 310);
  return true;
}
function syncFromLocation() { if (entered) goTo(roomFromHash(), { skipHash: true }); }

/* пролог */
let progress = 0, holding = false, holdRaf = 0, lastT = 0;
function holdFrame(t) {
  const dt = Math.min(64, Math.max(0, t - lastT)); lastT = t;
  progress = Math.min(1, Math.max(0, progress + (holding ? dt : -2 * dt) / 1200));
  ring.style.strokeDashoffset = 364.42 * (1 - progress);
  holdRaf = 0;
  if (holding) { setHoldTension(progress); if (progress >= 1) return enter(false); }
  if (holding || progress > 0) holdRaf = requestAnimationFrame(holdFrame);
}
function startHold() {
  if (entered || holding) return;
  holding = true; sealBtn.classList.add('is-holding');
  ensureAudio(); playVideo();
  if (!holdRaf) { lastT = performance.now(); holdRaf = requestAnimationFrame(holdFrame); }
}
function endHold() {
  if (!holding) return;
  holding = false; sealBtn.classList.remove('is-holding'); setHoldTension(0);
}
function enter(silent) {
  if (entered) return;
  entered = true; holding = false; muted = silent;
  cancelAnimationFrame(holdRaf); setHoldTension(0); sealBtn.classList.remove('is-holding');
  if (!silent) { triggerHaptic(28); ensureAudio(); playSfx('open'); startAmbient(); }
  playVideo(); FX.burstOutward(); FX.setIntensity('hall');
  prologue.classList.add('is-unlocked'); document.body.classList.remove('is-locked');
  setTimeout(() => { prologue.style.display = 'none'; prologue.setAttribute('aria-hidden', 'true'); }, 800);
  hud.classList.remove('is-hidden'); viewport.inert = false; updateSoundUI();
  const target = roomFromHash();
  if (target !== 'hall') { // чтобы «Назад» из прямой ссылки вёл в Холл
    try { history.replaceState(null, '', bare()); } catch (e) { /* file:// */ }
    goTo(target);
  }
}

/* события */
sealBtn.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  e.preventDefault();
  try { sealBtn.setPointerCapture(e.pointerId); } catch (err) { /* старый WebView */ }
  startHold();
});
['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(n => sealBtn.addEventListener(n, endHold));
sealBtn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) startHold(); } });
sealBtn.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); endHold(); } });
['contextmenu', 'selectstart'].forEach(n => sealBtn.addEventListener(n, e => e.preventDefault()));
$('#enter-muted-btn').addEventListener('click', () => enter(true));
soundBtn.addEventListener('click', toggleMute);
document.addEventListener('pointerdown', e => { // стальной блик по пропуску
  const card = e.target.closest('.portal-card');
  if (!card) return;
  card.classList.remove('is-glint'); void card.offsetWidth; card.classList.add('is-glint');
}, { passive: true });
// мобильные браузеры разрешают звук только на отпускании пальца
['pointerup', 'touchend', 'click', 'keydown'].forEach(n => document.addEventListener(n, resume, true));
document.addEventListener('click', e => { // capture: карточка под печатью не перевернётся
  const seal = e.target.closest('.secret-seal[data-seal]');
  if (!seal) return;
  e.preventDefault(); e.stopPropagation();
  collect(seal.dataset.seal, seal);
}, true);
document.addEventListener('click', e => {
  const link = e.target.closest('[data-go-room]');
  if (link) goTo(link.dataset.goRoom);
});
window.addEventListener('hashchange', syncFromLocation);
window.addEventListener('popstate', syncFromLocation);
window.addEventListener('resize', setVh);
if (window.visualViewport) ['resize', 'scroll'].forEach(n => window.visualViewport.addEventListener(n, setVh));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { endHold(); if (video) video.pause(); if (ac) ac.suspend().catch(() => {}); }
  else { playVideo(); if (!muted) resume(); }
});

window.DealerWorld = {
  data: D, goTo, toast,
  getCurrentRoom: () => current,
  onRoomEnter: (id, cb) => hook('enter', id, cb),
  onRoomLeave: (id, cb) => hook('leave', id, cb),
  audio: { get isMuted() { return muted; }, unlockAndStart, toggleMute, duckAmbient, playSfx, holdTension: setHoldTension, context: ensureAudio, get out() { return master; }, setAmbientDuck },
  seals: { has: n => found.has(Number(n)), collect, count: () => found.size, getAll: () => [...found].sort(), isArchiveUnlocked: () => archive, unlockArchive },
  utils: { normalizeUrl, escapeHtml, setScrollLock, triggerHaptic, formatTime }
};

viewport.inert = true;
setVh(); initVideo(); renderSeals();
if (found.size === 5) unlockArchive(false);
if (tg() && tg().BackButton) tg().BackButton.onClick(() => goTo('hall'));
FX.init(); FX.setIntensity('prologue');
})();
