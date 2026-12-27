(() => {
'use strict';
const D = window.DEALER_DATA;
if (!D) return;
const doc = document, root = doc.documentElement;
const $ = s => doc.querySelector(s), $$ = s => [...doc.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const on = (el, ev, fn, o) => el?.addEventListener(ev, fn, o);
const FX = () => window.DealerEffects;
const family = D.family || {}, admins = D.admins || [], tracks = D.playlist || [], unions = D.unions || [];
const state = { started: false, muted: false, playing: false, idx: 0, shuffle: false, repeat: 'off', seeking: false };

function h(tag, cls, text, attrs) {
  const e = doc.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (tag === 'button') e.type = 'button';
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } }
};
const vibrate = p => { try { navigator.vibrate?.(p); } catch { /* нет вибрации */ } };
function safeUrl(s) {
  s = String(s || '').trim();
  if (/^t\.me\//i.test(s)) s = 'https://' + s;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; }
}
function linkTo(a, url) {
  const href = safeUrl(url);
  if (!a) return;
  if (!href) { a.style.display = 'none'; return; }
  a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
}
let toastTimer = 0;
function showToast(text, duration = 2600) {
  const t = $('#toast');
  if (!t) return;
  clearTimeout(toastTimer);
  t.textContent = text; t.classList.add('is-visible');
  toastTimer = setTimeout(() => t.classList.remove('is-visible'), duration);
}
const lock = v => { root.style.overflow = v ? 'hidden' : ''; };

/* ---------- Web Audio ---------- */
let ac, master, duck, noiseBuf, ambient = false, nextBeat = 0, beatNo = 0;
function audioInit() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return false;
  try {
    if (!ac) {
      ac = new C();
      const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
      master = gain(state.muted ? 0 : 1, comp);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return true;
  } catch { return false; }
}
function gain(v, to) { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }
function filter(type, f, to, q = .7) {
  const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n;
}
function osc(type, f, to, detune = 0) {
  const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(to); o.start(); return o;
}
function ramp(p, v, sec) {
  const t = ac.currentTime;
  p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + sec);
}
const duckAmbient = v => { if (duck) ramp(duck.gain, v ? 0 : 1, .4); };
function startAmbient() {
  if (ambient || !audioInit()) return;
  ambient = true;
  duck = gain(state.playing ? 0 : 1, master);
  const bus = gain(0, duck); ramp(bus.gain, .19, 2);
  const pad = filter('lowpass', 280, bus), padGain = gain(.14, pad);
  [73.42, 87.31, 110].forEach(f => { osc('sine', f, padGain, -11); osc('triangle', f, padGain, 9); });
  const depth = ac.createGain(); depth.gain.value = 70; depth.connect(pad.frequency); osc('sine', .07, depth);
  const room = ac.createBufferSource(); room.buffer = noiseBuf; room.loop = true;
  room.connect(filter('bandpass', 2400, gain(.03, bus), .6)); room.start();
  const low = filter('lowpass', 110, bus);
  nextBeat = ac.currentTime + .1;
  setInterval(() => {
    if (ac.state !== 'running') return;
    if (nextBeat < ac.currentTime) nextBeat = ac.currentTime + .05;
    while (nextBeat < ac.currentTime + .25) {
      tone(52, .5, [.9, .4, .7, .4][beatNo++ % 4], 'sine', 48, nextBeat, low);
      nextBeat += 60 / 94;
    }
  }, 100);
}
function envelope(vol, dur, at, to) {
  const g = gain(0, to);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .006);
  g.gain.exponentialRampToValueAtTime(.001, at + dur);
  return g;
}
function tone(f, dur, vol, type = 'sine', end = f, at = ac.currentTime, to = master) {
  const o = ac.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(end, at + dur);
  o.connect(envelope(vol, dur, at, to)); o.start(at); o.stop(at + dur + .02);
}
function noise(dur, vol, type, f) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf;
  s.connect(filter(type, f, envelope(vol, dur, ac.currentTime, master))); s.start(); s.stop(ac.currentTime + dur + .02);
}
const sfx = fn => () => { if (ac && !state.muted) fn(); };
const playOpenChord = sfx(() => { tone(72, 1.2, .6, 'sine', 34); noise(.8, .1, 'bandpass', 3400); [293.7, 440, 698.5].forEach(f => tone(f, 1.5, .035, 'triangle')); });
const playFanClick = sfx(() => { noise(.018, .25, 'highpass', 3500); tone(900, .03, .05, 'triangle'); });
const playWaterDrop = sfx(() => tone(300, .24, .3, 'sine', 85));
const playLanternTick = sfx(() => { tone(520, .09, .16, 'triangle', 420); tone(1560, .18, .035); });
const playVinylDrop = sfx(() => noise(.012, .22, 'bandpass', 1800));
const playSealChime = sfx(() => { tone(1174.7, 2.2, .11); tone(1760, 2.6, .07); });

const audio = $('#family-audio'), soundBtn = $('#sound-toggle');
function paintSound() {
  if (!soundBtn) return;
  soundBtn.classList.toggle('is-muted', state.muted);
  soundBtn.classList.toggle('is-playing', !state.muted);
  soundBtn.setAttribute('aria-pressed', String(state.muted));
  soundBtn.setAttribute('aria-label', state.muted ? 'Включить звук' : 'Выключить звук');
}
function setMuted(v) {
  state.muted = v;
  if (!v && audioInit()) { startAmbient(); duckAmbient(state.playing); }
  if (master) ramp(master.gain, v ? 0 : 1, .3);
  if (audio) audio.muted = v;
  paintSound();
}
on(soundBtn, 'click', () => setMuted(!state.muted));
['pointerup', 'touchend', 'keydown'].forEach(ev => on(doc, ev, () => {
  if (ac?.state === 'suspended' && !doc.hidden) ac.resume().catch(() => {});
}, { passive: true }));
on(doc, 'visibilitychange', () => { if (ac) (doc.hidden ? ac.suspend() : ac.resume()).catch(() => {}); });

/* ---------- пролог ---------- */
const prologue = $('#prologue'), holdBtn = $('#seal-hold-btn'), ring = $('.seal-progress-ring'), hint = $('.prologue-hint');
const LEN = ring?.getTotalLength?.() || 2 * Math.PI * 54;
let progress = 0, holding = false, holdRaf = 0, prevT = 0;
function step(t) {
  const dt = Math.max(0, t - prevT); prevT = t;
  progress = clamp(progress + (holding ? dt / 1200 : -dt / 600), 0, 1);
  if (ring) ring.style.strokeDashoffset = LEN * (1 - progress);
  holdRaf = 0;
  if (progress >= 1) unlock(false);
  else if (holding || progress > 0) holdRaf = requestAnimationFrame(step);
}
function hold(v) {
  if (state.started || holding === v) return;
  holding = v;
  holdBtn.classList.toggle('is-holding', v);
  if (hint) hint.textContent = v ? 'Ещё мгновение...' : 'Удерживайте печать';
  if (!holdRaf) { prevT = performance.now(); holdRaf = requestAnimationFrame(step); }
}
function unlock(muted) {
  if (state.started) return;
  state.started = true; state.muted = muted;
  if (!muted) { vibrate(25); startAmbient(); playOpenChord(); }
  paintSound();
  FX()?.burstOutward?.();
  prologue?.classList.add('is-unlocked');
  lock(false);
  setTimeout(() => $('#chrome')?.classList.remove('is-hidden'), 680);
  setTimeout(() => { if (prologue) { prologue.style.display = 'none'; prologue.setAttribute('aria-hidden', 'true'); } }, 950);
}
if (prologue && holdBtn) {
  lock(true);
  if (ring) ring.style.strokeDasharray = LEN;
  on(holdBtn, 'pointerdown', e => { e.preventDefault(); holdBtn.setPointerCapture?.(e.pointerId); audioInit(); hold(true); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => on(holdBtn, ev, () => hold(false)));
  ['contextmenu', 'selectstart'].forEach(ev => on(holdBtn, ev, e => e.preventDefault()));
  on(holdBtn, 'keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); audioInit(); hold(true); } });
  on(holdBtn, 'keyup', () => hold(false));
  on($('#enter-muted-btn'), 'click', () => unlock(true));
}
const goTo = id => doc.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
on($('#scroll-down-btn'), 'click', () => goTo('admins'));
const bg = family.optionalBg?.hero;
if (bg) {
  const layer = h('div');
  layer.style.cssText = 'position:absolute;inset:0;opacity:.14;pointer-events:none;background:center/cover no-repeat';
  layer.style.backgroundImage = `url(${JSON.stringify(bg)})`;
  $('#hero')?.prepend(layer);
}

/* ---------- веер и досье ---------- */
const fan = $('#fan-stage'), drawer = $('#admin-drawer'), backdrop = $('#drawer-backdrop'), content = $('#drawer-content');
const letter = a => String(a.name || a.title || a.role || '·')[0];
function picture(box, src, item) {
  const fallback = () => { box.textContent = letter(item); };
  if (!src) { fallback(); return box; }
  const img = h('img', '', null, { alt: item.name || item.title || '', loading: 'lazy', decoding: 'async' });
  img.onerror = fallback; img.src = src;
  box.replaceChildren(img);
  return box;
}
function statusLine(a) {
  const p = h('p', '', a.character + ' · '), live = a.status === 'active';
  const s = h('span', '', live ? '● актив' : '○ рест');
  s.style.color = live ? 'var(--blue-ice)' : 'var(--ink-dim)';
  p.append(s);
  return p;
}
function sealButton(n) {
  const b = h('button', 'secret-seal', null, { 'data-seal': n, 'aria-label': 'Скрытая печать ' + n });
  b.innerHTML = '<svg><use href="#flake"/></svg>';
  return b;
}
function setBlade(a) {
  $$('.fan-blade').forEach((b, i) => {
    b.classList.toggle('is-active', i === a);
    b.style.setProperty('--fan-shift', Math.sign(i - a) * 24 + 'px');
    b.style.zIndex = i === a ? 12 : 10 - Math.abs(i - a);
    b.setAttribute('aria-expanded', String(i === a));
  });
}
admins.forEach((a, i) => {
  const blade = h('div', 'fan-blade', null, { 'data-index': i, tabindex: 0, role: 'button', 'aria-label': a.role + ' ' + a.name });
  const info = h('div', 'fan-info');
  info.append(h('p', 'stamp', a.role), h('h3', '', a.name), statusLine(a), h('button', 'fan-open-btn', 'Открыть профиль →'));
  blade.append(picture(h('div', 'fan-media'), a.photos?.[0], a), h('span', 'fan-vertical', a.role + ' · ' + a.name), info);
  const act = e => {
    if (e.target.closest('.fan-open-btn') || blade.classList.contains('is-active')) openDrawer(a);
    else { setBlade(i); playFanClick(); }
  };
  on(blade, 'click', act);
  on(blade, 'keydown', e => { if (e.target === blade && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(e); } });
  fan?.append(blade);
});
setBlade(0);
function openDrawer(a) {
  if (!drawer || !content) return;
  content.replaceChildren();
  if (a.photos?.length) {
    const box = picture(h('div'), a.photos[0], a);
    content.append(box);
    if (a.photos.length > 1) a.photos.forEach((src, i) => {
      const b = h('button', 'ghost', String(i + 1).padStart(2, '0'));
      on(b, 'click', () => picture(box, src, a));
      content.append(b);
    });
  } else {
    const big = h('div', '', letter(a));
    big.style.cssText = 'font:120px/1.4 var(--serif);text-align:center;opacity:.3;background:var(--bg-cobalt-wash)';
    content.append(big);
  }
  content.append(h('p', 'stamp', a.role + ' · ' + a.roleLabel), h('h2', '', a.name), statusLine(a),
    h('blockquote', '', a.quote), h('p', '', a.bio), h('p', '', 'Любимый трек: ' + a.track));
  if (safeUrl(a.telegram)) { const l = h('a', 'ghost', 'Написать'); linkTo(l, a.telegram); content.append(l); }
  const note = h('p', 'stamp', 'D·F ARCHIVE');
  if (a.hasSecretSeal) note.append(sealButton(2));
  content.append(note);
  paintSeals();
  drawer.scrollTop = 0;
  drawer.classList.add('is-open'); backdrop?.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false'); lock(true);
}
function closeDrawer() {
  if (!drawer?.classList.contains('is-open')) return;
  drawer.classList.remove('is-open'); backdrop?.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true'); lock(false);
}
on($('#drawer-close'), 'click', closeDrawer);
on(backdrop, 'click', closeDrawer);
let swipeY = null, swipeD = 0;
on(drawer, 'touchstart', e => { swipeY = innerWidth < 768 && drawer.scrollTop <= 0 ? e.touches[0].clientY : null; swipeD = 0; }, { passive: true });
on(drawer, 'touchmove', e => {
  if (swipeY === null) return;
  swipeD = e.touches[0].clientY - swipeY;
  if (swipeD <= 0) return;
  e.preventDefault();
  drawer.style.transition = 'none'; drawer.style.transform = `translateY(${swipeD}px)`;
}, { passive: false });
['touchend', 'touchcancel'].forEach(ev => on(drawer, ev, () => {
  if (swipeY === null) return;
  drawer.style.transition = drawer.style.transform = '';
  if (swipeD > 85) closeDrawer();
  swipeY = null;
}));

/* ---------- правила ---------- */
(D.rules || []).forEach(r => {
  const item = h('div', 'rule-item', null, { tabindex: 0, role: 'button', 'aria-expanded': 'false' });
  const note = h('div', 'rule-note'); note.append(h('p', '', r.note));
  item.append(h('span', 'stamp', r.roman), h('strong', '', r.title), note);
  on(item, 'click', e => {
    const open = !item.classList.contains('is-open');
    $$('.rule-item').forEach(x => { x.classList.remove('is-open'); x.setAttribute('aria-expanded', 'false'); });
    item.classList.toggle('is-open', open); item.setAttribute('aria-expanded', String(open));
    playWaterDrop();
    const box = item.getBoundingClientRect();
    FX()?.addRipple?.(e.clientX || box.x + box.width / 2, e.clientY || box.y + box.height / 2, 1.15);
  });
  on(item, 'keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.click(); } });
  $('#rules-list')?.append(item);
});

/* ---------- союзы ---------- */
const popup = $('#union-popup'), overlay = $('#union-search-overlay'), input = $('#union-search-input'), results = $('#union-search-results');
let popupScroll = 0;
const closePopup = () => popup?.classList.remove('is-open');
function showUnion(u, x = innerWidth / 2, y = innerHeight / 2) {
  if (!popup) return;
  const close = h('button', 'x', '×', { 'aria-label': 'Закрыть' });
  on(close, 'click', closePopup);
  popup.replaceChildren(close, h('p', 'stamp', u.tier), h('h3', '', u.name), h('p', '', u.note));
  if (safeUrl(u.link)) { const l = h('a', 'ghost', 'Перейти →'); linkTo(l, u.link); popup.append(l); }
  popup.classList.add('is-open');
  const s = popup.style, small = innerWidth < 640;
  s.position = 'fixed';
  s.left = small ? '50%' : clamp(x + 16, 16, innerWidth - popup.offsetWidth - 16) + 'px';
  s.top = small ? 'auto' : clamp(y - popup.offsetHeight / 2, 72, Math.max(72, innerHeight - popup.offsetHeight - 16)) + 'px';
  s.bottom = small ? 'calc(24px + env(safe-area-inset-bottom))' : 'auto';
  s.transform = small ? 'translateX(-50%)' : 'none';
  popupScroll = scrollY;
}
on(doc, 'pointerdown', e => { if (popup && !popup.contains(e.target)) closePopup(); });
function search() {
  const q = input.value.trim().toLowerCase();
  const found = unions.filter(u => `${u.name} ${u.tier} ${u.note}`.toLowerCase().includes(q));
  results.replaceChildren(...found.map(u => {
    const b = h('button', '', `${u.name} · ${u.tier} — ${u.note}`);
    on(b, 'click', () => { closeSearch(); playLanternTick(); showUnion(u); });
    return b;
  }));
  if (!found.length) results.append(h('p', '', 'Ничего не найдено в реке союзов'));
}
function closeSearch() {
  if (!overlay?.classList.contains('is-open')) return;
  overlay.classList.remove('is-open'); input?.blur(); lock(false);
}
on($('#union-search-btn'), 'click', () => {
  if (!overlay || !input || !results) return;
  overlay.classList.add('is-open'); lock(true); input.value = ''; search(); input.focus();
});
on($('#union-search-close'), 'click', closeSearch);
on(input, 'input', search);
on(doc, 'keydown', e => { if (e.key === 'Escape') { closePopup(); closeSearch(); closeDrawer(); } });

/* ---------- плеер ---------- */
const queue = $('#playlist-queue'), disc = $('.vinyl-disc'), playBtn = $('#btn-play'), bar = $('#player-progress');
const tip = $('[data-audio-hint]');
const text = (s, v) => { const e = $(s); if (e) e.textContent = v; };
const fmt = s => Number.isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
const hasDuration = () => Number.isFinite(audio.duration) && audio.duration > 0;
function paintProgress(r) {
  const fill = $('#player-progress-fill'), thumb = $('#player-progress-thumb');
  if (fill) fill.style.width = r * 100 + '%';
  if (thumb) thumb.style.left = r * 100 + '%';
  text('#player-current-time', fmt(hasDuration() ? r * audio.duration : 0));
}
function paintQueue() {
  $$('.queue-row').forEach((row, i) => {
    const active = i === state.idx, live = active && state.playing, num = row.firstElementChild;
    row.classList.toggle('is-active', active); row.classList.toggle('is-playing', live);
    if (live) { const eq = h('span', 'eq'); eq.append(h('i'), h('i'), h('i')); num.replaceChildren(eq); }
    else num.textContent = String(i + 1).padStart(2, '0');
  });
}
function sync(v) {
  state.playing = v;
  disc?.classList.toggle('is-paused', !v);
  playBtn?.classList.toggle('is-playing', v);
  playBtn?.setAttribute('aria-label', v ? 'Пауза' : 'Играть');
  paintQueue();
  FX()?.setVinylPlaying?.(v);
  duckAmbient(v);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = v ? 'playing' : 'paused';
}
function missing() {
  if (tip) tip.textContent = 'Трек скоро появится · добавьте файл в assets/audio/';
  delete audio.dataset.i;
  sync(false);
}
function play(explicit) {
  const t = tracks[state.idx];
  if (!t) return;
  if (!t.src) { missing(); return; }
  if (explicit && state.muted) setMuted(false);
  audio.muted = state.muted;
  if (audio.dataset.i !== String(state.idx)) { audio.src = t.src; audio.dataset.i = state.idx; }
  if (tip) tip.textContent = '';
  playVinylDrop();
  audio.play()?.catch(err => {
    if (err.name === 'AbortError') return;
    if (err.name === 'NotSupportedError') missing();
    else { if (tip) tip.textContent = 'Нажмите Play ещё раз'; sync(false); }
  });
}
const toggle = () => audio.paused || audio.dataset.i !== String(state.idx) ? play(true) : audio.pause();
function load(i, autoplay) {
  const n = tracks.length;
  if (!n || !audio) return;
  state.idx = (i + n) % n;
  state.seeking = false;
  const t = tracks[state.idx];
  audio.pause(); delete audio.dataset.i; audio.removeAttribute('src'); audio.load();
  if (!autoplay) sync(false);
  text('.player-owner', 'выбор · ' + t.owner); text('.player-title', t.title);
  text('.player-artist', t.artist); text('.player-reason', t.reason);
  const label = $('.vinyl-label');
  if (label) {
    label.replaceChildren();
    if (t.cover) { const img = h('img', '', null, { alt: t.title }); img.onerror = () => img.remove(); img.src = t.cover; label.append(img); }
  }
  root.style.setProperty('--track-hue', String(t.accentHue));
  FX()?.setVinylHue?.(t.accentHue);
  if (tip) tip.textContent = '';
  paintProgress(0); text('#player-duration', t.duration); paintQueue();
  if ('mediaSession' in navigator && window.MediaMetadata) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: family.name, artwork: t.cover ? [{ src: t.cover }] : [] });
  }
  if (autoplay) play(false);
}
function nextIndex() {
  const n = tracks.length;
  if (!state.shuffle || n < 2) return state.idx + 1;
  return (state.idx + 1 + Math.floor(Math.random() * (n - 1))) % n;
}
const next = () => load(nextIndex(), state.playing);
const prev = () => { if (audio.currentTime > 3) audio.currentTime = 0; else load(state.idx - 1, state.playing); };
if (audio && queue) {
  tracks.forEach((t, i) => {
    const row = h('button', 'queue-row', null, { 'data-index': i, role: 'listitem' }), meta = h('span');
    meta.append(h('span', 'queue-title', t.title), h('span', 'queue-artist', `${t.artist} · ${t.owner} · ${t.ownerRole}`));
    row.append(h('span'), picture(h('span', 'queue-cover'), t.cover, t), meta, h('span', '', t.duration));
    on(row, 'click', () => { if (i === state.idx) toggle(); else { load(i, false); play(true); } });
    queue.append(row);
  });
  load(0, false);
  on(playBtn, 'click', toggle);
  on($('#btn-next'), 'click', next);
  on($('#btn-prev'), 'click', prev);
  on($('#btn-shuffle'), 'click', e => {
    state.shuffle = !state.shuffle;
    e.currentTarget.classList.toggle('is-active', state.shuffle);
    e.currentTarget.setAttribute('aria-pressed', String(state.shuffle));
  });
  on($('#btn-repeat'), 'click', e => {
    state.repeat = { off: 'all', all: 'one', one: 'off' }[state.repeat];
    const label = { off: 'Повтор выключен', all: 'Повтор всех', one: 'Повтор трека' }[state.repeat];
    e.currentTarget.dataset.mode = state.repeat;
    e.currentTarget.setAttribute('aria-label', label); showToast(label);
  });
  on(audio, 'playing', () => sync(true));
  on(audio, 'pause', () => sync(false));
  on(audio, 'error', () => { if (audio.getAttribute('src')) missing(); });
  on(audio, 'durationchange', () => { if (hasDuration()) text('#player-duration', fmt(audio.duration)); });
  on(audio, 'timeupdate', () => { if (!state.seeking && hasDuration()) paintProgress(audio.currentTime / audio.duration); });
  on(audio, 'ended', () => {
    if (state.repeat === 'one') { audio.currentTime = 0; play(false); }
    else if (state.shuffle || state.repeat === 'all' || state.idx < tracks.length - 1) load(nextIndex(), true);
    else { audio.currentTime = 0; paintProgress(0); sync(false); }
  });
  let ratio = 0;
  const seekMove = e => {
    const r = bar.getBoundingClientRect();
    ratio = clamp((e.clientX - r.left) / r.width, 0, 1); paintProgress(ratio);
  };
  on(bar, 'pointerdown', e => { if (!hasDuration()) return; state.seeking = true; bar.setPointerCapture?.(e.pointerId); seekMove(e); });
  on(bar, 'pointermove', e => { if (state.seeking) seekMove(e); });
  on(bar, 'pointerup', () => { if (state.seeking && hasDuration()) audio.currentTime = ratio * audio.duration; state.seeking = false; });
  on(bar, 'pointercancel', () => { state.seeking = false; });
  on(bar, 'keydown', e => {
    const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key];
    if (d && hasDuration()) { e.preventDefault(); audio.currentTime = clamp(audio.currentTime + d, 0, audio.duration); }
  });
  if ('mediaSession' in navigator) {
    const handlers = { play: () => play(true), pause: () => audio.pause(), previoustrack: prev, nexttrack: next,
      seekto: d => { if (hasDuration()) audio.currentTime = d.seekTime; } };
    for (const k in handlers) try { navigator.mediaSession.setActionHandler(k, handlers[k]); } catch { /* не поддерживается */ }
  }
}

/* ---------- записки ---------- */
const table = $('.memo-table'), memos = [];
let topZ = 1;
function place(m, x, y) {
  m.x = clamp(x, 6, Math.max(6, table.clientWidth - m.el.offsetWidth - 6));
  m.y = clamp(y, 8, Math.max(8, table.clientHeight - m.el.offsetHeight - 8));
  m.el.style.left = m.x + 'px'; m.el.style.top = m.y + 'px';
}
if (table) (D.memes || []).forEach((d, i) => {
  const el = h('div', 'memo-card'), inner = h('div', 'memo-inner'), front = h('div', 'memo-front'), back = h('div', 'memo-back');
  const flip = () => { const f = el.classList.toggle('is-flipped'); front.inert = f; back.inert = !f; };
  const flipBtn = () => { const b = h('button', 'memo-flip-btn', '↻', { 'aria-label': 'Перевернуть' }); on(b, 'click', flip); return b; };
  front.append(h('p', 'stamp', '#' + String(i + 1).padStart(2, '0')), h('p', '', d.frontQuote), flipBtn());
  back.append(h('p', '', d.backAuthor), h('hr'), h('p', '', d.backContext), flipBtn());
  if (d.hasSecretSeal) back.append(sealButton(5));
  back.inert = true;
  inner.append(front, back); el.append(inner); table.append(el);
  el.style.transform = `rotate(${d.rotation}deg)`;
  const m = { el }; memos.push(m);
  place(m, d.xPct / 100 * table.clientWidth, d.yPct / 100 * table.clientHeight);
  let drag = null, lastTap = 0;
  on(el, 'pointerdown', e => {
    if (e.target.closest('button')) return;
    el.setPointerCapture?.(e.pointerId); el.style.zIndex = ++topZ;
    drag = { px: e.clientX, py: e.clientY, x: m.x, y: m.y, moved: false };
  });
  on(el, 'pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.px, dy = e.clientY - drag.py;
    if (Math.hypot(dx, dy) >= 6) drag.moved = true;
    if (drag.moved) place(m, drag.x + dx, drag.y + dy);
  });
  on(el, 'pointerup', e => {
    if (drag && !drag.moved) {
      if (e.timeStamp - lastTap < 320) { flip(); lastTap = 0; } else lastTap = e.timeStamp;
    }
    drag = null;
  });
  on(el, 'pointercancel', () => { drag = null; });
});

/* ---------- печати и архив ---------- */
const SEALS = 'dealer_seals_v1', ARCHIVE = 'dealer_archive_unlocked_v1';
let saved = [];
try { const v = JSON.parse(store.get(SEALS)); if (Array.isArray(v)) saved = v.filter(n => [1, 2, 3, 4, 5].includes(n)); } catch { /* повреждённая запись */ }
const found = new Set(saved);
const counter = $('#seal-counter');
function paintSeals() {
  $$('.secret-seal').forEach(b => b.classList.toggle('is-found', found.has(+b.dataset.seal)));
  $$('.seal-slot').forEach(b => b.classList.toggle('is-lit', found.has(+b.dataset.slot)));
  if (counter) counter.textContent = `✦ ${found.size}/5`;
}
function collectSeal(n) {
  counter?.classList.add('is-flash');
  setTimeout(() => counter?.classList.remove('is-flash'), 700);
  if (found.has(n)) return;
  found.add(n); store.set(SEALS, JSON.stringify([...found]));
  paintSeals(); playSealChime(); vibrate([15, 30, 15]);
  showToast(`Найдена печать ${found.size}/5`);
  if (found.size === 5) setTimeout(unlockArchive, 500, true);
}
on(doc, 'click', e => {
  const b = e.target.closest?.('.secret-seal');
  if (!b) return;
  e.stopPropagation(); collectSeal(+b.dataset.seal);
}, true);
on(counter, 'click', () => goTo('archive'));

const chronicle = $('#chronicle-content'), list = $('#constellation-list'), svg = $('#constellation-svg');
function drawLines() {
  if (!svg) return;
  const box = svg.getBoundingClientRect();
  if (!box.width) return;
  const pts = $$('#constellation-list i').map(d => { const r = d.getBoundingClientRect(); return [r.x + r.width / 2 - box.x, r.y + r.height / 2 - box.y]; });
  svg.replaceChildren(...pts.slice(1).map((p, i) => {
    const l = doc.createElementNS('http://www.w3.org/2000/svg', 'line');
    [['x1', pts[i][0]], ['y1', pts[i][1]], ['x2', p[0]], ['y2', p[1]], ['stroke', 'rgba(124,196,255,.38)']].forEach(([k, v]) => l.setAttribute(k, v));
    return l;
  }));
}
function unlockArchive(announce) {
  if (!chronicle || !list || chronicle.classList.contains('is-unlocked')) return;
  const locked = $('#archive-locked');
  if (locked) locked.style.display = 'none';
  chronicle.classList.add('is-unlocked'); store.set(ARCHIVE, '1');
  if (svg) svg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;background:none;overflow:visible;pointer-events:none';
  (D.timeline || []).forEach((s, i) => {
    const li = h('li'), dot = h('i'), left = i % 2 === 0;
    li.style.cssText = `position:relative;text-align:${left ? 'right' : 'left'};padding-${left ? 'right' : 'left'}:18px`;
    dot.style.cssText = `position:absolute;top:6px;${left ? 'right' : 'left'}:0;width:7px;height:7px;border-radius:50%;background:var(--ink-moon);box-shadow:0 0 10px var(--blue-ice)`;
    li.append(dot, h('p', 'stamp', s.date), h('h4', '', s.title), h('p', '', s.text));
    list.append(li);
  });
  requestAnimationFrame(drawLines); setTimeout(drawLines, 350);
  if (announce) showToast('Тайный архив открыт');
}
$$('.seal-slot').forEach(b => on(b, 'click', () => {
  const n = +b.dataset.slot, hints = D.sealHints || [];
  text('#seal-hint-box', found.has(n) ? 'Эта печать уже горит' : (Array.isArray(hints) ? hints[n - 1] : hints[n]) || '');
}));
const form = $('#passphrase-form'), pass = $('#passphrase-input');
on($('#passphrase-toggle'), 'click', () => { if (!form) return; form.hidden = !form.hidden; if (!form.hidden) pass?.focus(); });
on(form, 'submit', e => {
  e.preventDefault();
  const ok = pass.value.trim().toLowerCase() === (family.passphrase || 'ballin').toLowerCase();
  text('#passphrase-error', ok ? '' : 'Не то слово. Дом молчит.');
  pass.value = '';
  if (ok) unlockArchive(true);
});
paintSeals();
if (store.get(ARCHIVE) === '1' || found.size === 5) unlockArchive(false);

const refit = () => { memos.forEach(m => place(m, m.x, m.y)); drawLines(); };
if ('ResizeObserver' in window) {
  const ro = new ResizeObserver(refit);
  [table, chronicle].forEach(e => e && ro.observe(e));
} else on(window, 'resize', refit);

/* ---------- футер, навигация, эффекты ---------- */
const links = family.links || {};
$$('[data-link]').forEach(a => linkTo(a, links[a.dataset.link]));
const credit = $('#author-credit');
if (credit) {
  credit.textContent = 'Crafted in midnight ink · ' + (links.authorName || 'ST★R');
  if (safeUrl(links.authorUrl)) linkTo(credit, links.authorUrl);
}
const dots = $$('.nav-dot');
dots.forEach(d => on(d, 'click', () => goTo(d.dataset.target)));
let navRaf = 0;
function paintNav() {
  navRaf = 0;
  const mid = innerHeight / 2;
  let current = 'hero';
  dots.forEach(d => { if (doc.getElementById(d.dataset.target)?.getBoundingClientRect().top <= mid) current = d.dataset.target; });
  if (innerHeight + scrollY >= root.scrollHeight - 4) current = 'archive';
  dots.forEach(d => d.classList.toggle('is-active', d.dataset.target === current));
  if (popup?.classList.contains('is-open') && Math.abs(scrollY - popupScroll) > 120) closePopup();
}
on(window, 'scroll', () => { if (!navRaf && state.started) navRaf = requestAnimationFrame(paintNav); }, { passive: true });

FX()?.init?.({
  onUnionSelect: (u, x, y) => { playLanternTick(); showUnion(u, x, y); },
  onSecretLantern: () => collectSeal(4)
});
paintSound();
})();
