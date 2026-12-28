/* DEALER FAMILY · 01 // DOSSIER · «Рука дилера» */
(() => {
'use strict';
const W = window.DealerWorld, mount = document.getElementById('mount-dossier');
const admins = W && W.data && W.data.admins;
if (!mount || !Array.isArray(admins) || !admins.length || document.getElementById('dossier-inspect')) return;

const { escapeHtml: esc, normalizeUrl, triggerHaptic: haptic } = W.utils;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const narrow = window.matchMedia('(max-width: 819px)');
const count = admins.length, year = (W.data.family && W.data.family.foundedYear) || 2022;
const pad = v => String(v).padStart(2, '0');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const ROLES = {
  OWN: ['主', '壱', '<path d="M10 32 9 16l9 9 6-16 6 16 9-9-1 16ZM8 38h32M24 23l3.5 4.5L24 32l-3.5-4.5Z"/>'],
  CHAT: ['談', '弐', '<path d="M24 12v24M18 16a11 11 0 0 0 0 16M30 16a11 11 0 0 1 0 16M11 10a20 20 0 0 0 0 28M37 10a20 20 0 0 1 0 28"/>'],
  UNION: ['縁', '参', '<circle cx="18" cy="24" r="12"/><circle cx="30" cy="24" r="12"/><path d="m24 19 3 5-3 5-3-5Z"/>'],
  INFO: ['録', '肆', '<path d="M5 24q19-17 38 0-19 17-38 0ZM5 12V5h7M36 5h7v7M43 36v7h-7M12 43H5v-7"/><circle cx="24" cy="24" r="6"/>'],
  INTER: ['遊', '伍', '<path d="M24 3q2 19 21 21-19 2-21 21-2-19-21-21 19-2 21-21ZM12 12l6 6M36 12l-6 6M12 36l6-6M36 36l-6-6"/>']
};
const roleOf = (a, i) => {
  const [kanji, daiji, path] = ROLES[String(a.role).toUpperCase()] || ['家', ['壱', '弐', '参', '肆', '伍'][i % 5], '<path d="m24 6 14 18-14 18-14-18Z"/>'];
  return { kanji: esc(a.kanji || kanji), daiji: esc(a.daiji || daiji), path };
};
const rings = (x, y, from, step, n) => Array.from({ length: n }, (_, k) => `<circle cx="${x}" cy="${y}" r="${from + k * step}"/>`).join('');
const lines = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');
const PATTERNS = {
  sovereign: () => rings(150, 0, 44, 14, 14) + '<path d="M150 0v435M40 435V300M260 435V300"/>',
  pulse: () => rings(150, 435, 40, 22, 11) + rings(150, 174, 70, 9, 3),
  envoy: () => lines(16, k => `<path d="M${k * 30 - 150} 0l300 435M${k * 30 + 150} 0l-300 435"/>`),
  archive: () => lines(12, k => `<path d="M${k * 27} 0v435"/>`) + lines(17, k => `<path d="M0 ${k * 27}h300M4 ${k * 27 + 13}h8"/>`),
  spark: () => lines(14, k => `<path d="M300 0 ${k * 34 - 130} 435"/>`) + '<path d="M250 0 20 435h60L280 0Z"/>' + rings(300, 0, 30, 26, 4)
};
const engraving = (r, a) => `<div class="card-engraving"><svg class="engraving-guilloche" viewBox="0 0 300 435" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(PATTERNS[a.archetype] || PATTERNS.sovereign)()}</svg><span class="engraving-halftone"></span><span class="engraving-kanji" aria-hidden="true">${r.kanji}</span><span class="engraving-emblem"><svg viewBox="0 0 48 48" aria-hidden="true">${r.path}</svg></span><span class="engraving-frame"></span></div>`;
/* эквалайзер: вертикальные риски, ритм зависит от номера админа */
const ticks = (seed, n, fixed) => `<svg class="eq" height="16"${fixed ? ` width="${n * 4}"` : ''} aria-hidden="true">${lines(n, k => {
  const h = 3 + ((k * 7 + seed * 5 + k * k) % 11), peak = (k + seed * 3) % Math.round(n / 3) === 2;
  const height = peak ? 16 : h;
  return `<rect x="${(k * 100 / n).toFixed(2)}%" y="${(16 - height) / 2}" width="1.7" height="${height}" rx="1"${peak ? ' class="is-peak"' : ''}/>`;
})}</svg>`;
const status = a => a.status === 'rest'
  ? '<span class="card-status is-rest"><i></i>РЕСТ</span>'
  : '<span class="card-status is-active"><i></i>АКТИВ</span>';
const sealFound = () => W.seals.has(2);
const sealHtml = a => a.hasSecretSeal === true
  ? `<button class="secret-seal${sealFound() ? ' is-found' : ''}" data-seal="2" type="button" aria-label="Скрытая печать 2"><svg viewBox="0 0 18 18"><path d="M9 1v16M2 5l14 8M16 5 2 13M9 5l3.5 4L9 13 5.5 9Z"/></svg></button>` : '';
function normalizeMediaSrc(src) {
  const s = String(src || '').trim();
  if (/^assets\/[a-z0-9/_\-.]+$/i.test(s)) return s.includes('..') ? '' : s;
  return /^https?:\/\//i.test(s) ? normalizeUrl(s) : '';
}
const photosOf = a => (Array.isArray(a.photos) ? a.photos : []).map(normalizeMediaSrc).filter(Boolean);
function makePortrait(src) {
  const img = new Image();
  img.className = 'card-photo'; img.loading = 'eager'; img.decoding = 'sync'; img.draggable = false;
  img.addEventListener('error', () => { img.bad = true; if (img.onBad) img.onBad(); });
  img.src = src;
  if (img.decode) img.decode().catch(() => {});
  return img;
}
const portraits = new Map(); // готовые кадры для досье
const portrait = src => portraits.get(src) || portraits.set(src, makePortrait(src)).get(src);
function addPhoto(box, img, alt, onFail) {
  const fail = () => { img.remove(); box.classList.remove('has-img'); if (onFail) onFail(); };
  img.alt = alt;
  if (img.bad) return fail();
  img.onBad = fail;
  box.classList.add('has-img'); box.appendChild(img); // гравюра скрыта, пока фото не дало error
}

/* штрихкод: детерминированный узор из роли и номера */
const style = document.createElement('style');
style.textContent = admins.map((a, i) => {
  let s = i * 31 + 7, x = 0;
  for (const ch of String(a.role)) s = (s * 33 + ch.charCodeAt(0)) % 9973;
  const stops = [];
  for (let k = 0; k < 6; k++) {
    s = (s * 73 + 41) % 9973;
    const bar = 1 + s % 3, gap = 1 + (s >> 3) % 3;
    stops.push(`var(--chrome-mid) ${x}px ${x + bar}px`, `transparent ${x + bar}px ${x + bar + gap}px`);
    x += bar + gap;
  }
  return `.card-barcode[data-bars="${i}"]::before{background:repeating-linear-gradient(90deg,${stops})}`;
}).join('');
document.head.appendChild(style);

const audioHtml = (a, i, extra, n, seek = '<i></i>') => `<div class="pass-audio${extra} is-pending" data-track="${i}"><button class="pass-audio-btn is-pending" type="button" aria-label="Аудио скоро" aria-disabled="true"></button><span class="pass-track-text"><span>${esc(a.track)}</span><span class="track-tag">${esc(a.trackTag)}</span></span>${ticks(i, n, n < 20)}<div class="audio-line"><span class="audio-seek">${seek}</span><span class="audio-soon">АУДИО · СКОРО</span><span class="audio-time">--:--</span></div></div>`;
const cardHtml = (a, i) => {
  const r = roleOf(a, i), no = pad(i + 1), bars = `<span class="card-barcode" data-bars="${i}">`;
  const name = `<span class="card-name">${esc(a.name)}</span>`;
  const glint = '<span class="card-flip-glint"></span>';
  return `<article class="dealer-card" data-index="${i}" data-archetype="${esc(a.archetype)}" data-admin="${esc(a.id)}" style="--i:${i};--deal-delay:${i * 60}ms" aria-label="${esc(a.name)}, ${esc(a.role)}"><div class="dealer-card-inner">
<div class="dealer-face dealer-face--front"><div class="card-artwork">${engraving(r, a)}</div><div class="card-foil"></div><div class="card-rim"></div>
<div class="card-top"><span class="card-daiji"><b>${r.daiji}</b><span>${no} / ${esc(a.role)}</span></span>${status(a)}</div>
<div class="card-bottom"><span class="card-role-label">${esc(a.roleLabel)}</span>${name}<span class="card-character">${esc(a.character)} · ${esc(a.shadeTitle)}</span>${bars}${esc(a.edition)}</span><button class="card-flip-trigger" type="button">ПРОПУСК ↻</button></div>${glint}<div class="card-dim-overlay"></div></div>
<div class="dealer-face dealer-face--back"><span class="engraving-halftone"></span><span class="pass-watermark" aria-hidden="true">${r.kanji}</span><span class="pass-frame"></span><span class="pass-notch"></span>
<div class="pass-header"><span>JK // ${esc(a.archetypeCode)} · EST. ${esc(year)}</span><span class="pass-kanji-seal">${r.kanji}</span></div>
<div class="pass-identity">${name}<div class="pass-role"><span>${esc(a.role)} · ${r.kanji}</span>${status(a)}</div></div>
<div class="pass-teaser">${esc(a.backTeaser || a.quote)}</div>
<div class="pass-divider">ALL ACCESS // 02:14</div>
${audioHtml(a, i, '', 16)}
<div class="pass-actions"><button class="pass-expand-btn" type="button">ПОЛНОЕ ДОСЬЕ →</button><button class="pass-unflip-btn" type="button" aria-label="Перевернуть обратно">↻</button></div>
<div class="pass-footer">${bars}DF-${esc(year)} // ${no}</span>${sealHtml(a)}</div>${glint}<div class="card-dim-overlay"></div></div>
</div></article>`;
};

mount.innerHTML = `<div class="dossier-shell">
<div class="dossier-meta-bar"><span class="dossier-meta-left"><b class="dossier-title">ПЯТЬ ГРАНЕЙ JK</b><span class="dossier-counter" aria-live="polite"></span><span class="dossier-inspect-dots" aria-hidden="true">${'<i></i>'.repeat(count)}</span></span><span class="dossier-hint"><span class="hint-wide">СВАЙП · ПЕРЕВОРОТ</span><span class="hint-narrow">ТАП · ПЕРЕВОРОТ</span></span></div>
<div class="dossier-stage"><div class="dossier-spotlight" aria-hidden="true"></div><div class="dealer-hand">${admins.map(cardHtml).join('')}</div></div>
<div class="dossier-rail" role="tablist">${admins.map((a, i) => `<button class="rail-tab" type="button" role="tab" data-index="${i}"><b>${pad(i + 1)}</b><span>${esc(a.role)}</span></button>`).join('')}<span class="rail-indicator"></span></div></div>`;

const $ = s => mount.querySelector(s), $$ = s => [...mount.querySelectorAll(s)];
const stage = $('.dossier-stage'), hand = $('.dealer-hand'), rail = $('.dossier-rail'), counter = $('.dossier-counter');
const cards = $$('.dealer-card'), tabs = $$('.rail-tab'), dots = $$('.dossier-inspect-dots i');
rail.style.gridTemplateColumns = `repeat(${count},1fr)`;
$('.rail-indicator').style.width = `${100 / count}%`;
cards.forEach((card, i) => {
  const src = photosOf(admins[i])[0];
  if (src) addPhoto(card.querySelector('.card-artwork'), makePortrait(src), String(admins[i].name || ''));
});

const layer = document.createElement('div');
layer.id = 'dossier-inspect';
layer.setAttribute('aria-hidden', 'true');
layer.innerHTML = '<div class="inspect-backdrop"></div><div class="inspect-sheet" role="dialog" aria-modal="true" aria-label="Досье"><div class="inspect-handle"></div><button class="inspect-close" type="button" aria-label="Закрыть">✕</button><div class="inspect-scroll"></div></div>';
document.body.appendChild(layer);
const sheet = layer.querySelector('.inspect-sheet'), scroller = layer.querySelector('.inspect-scroll');

let active = Math.min(2, count - 1), lastSfx = 0;
const isOpen = () => layer.classList.contains('is-open');
const isFlipped = i => cards[i].firstElementChild.classList.contains('is-flipped');
function cardSound() {
  const now = performance.now();
  if (now - lastSfx >= 70) { lastSfx = now; W.audio.playSfx('card'); }
}
function syncSeals() {
  const on = sealFound();
  document.querySelectorAll('.secret-seal[data-seal="2"]').forEach(el => el.classList.toggle('is-found', on));
}
/* один Audio на все карты, создаётся только по нажатию Play */
let audio = null, track = -1, shuffleTimer = 0;
const broken = new Set();
const trackSrcOf = i => broken.has(i) ? '' : normalizeMediaSrc(admins[i].trackSrc);
function duck(on) {
  const api = W.audio;
  if (api && typeof api.duckAmbient === 'function') { try { api.duckAmbient(on); } catch (e) { /* другой движок */ } }
}
function paintAudio() {
  document.querySelectorAll('[data-track]').forEach(el => {
    const i = Number(el.dataset.track), mine = !!audio && track === i, on = mine && !audio.paused && !audio.ended;
    const src = trackSrcOf(i), btn = el.querySelector('.pass-audio-btn');
    el.classList.toggle('is-playing', on); el.classList.toggle('is-pending', !src); btn.classList.toggle('is-pending', !src);
    btn.setAttribute('aria-disabled', String(!src)); btn.setAttribute('aria-label', !src ? 'Аудио скоро' : on ? 'Пауза' : 'Слушать');
    const range = el.querySelector('input'), bar = el.querySelector('.audio-seek i');
    const length = src && mine && Number.isFinite(audio.duration) ? audio.duration : 0;
    const now = length ? audio.currentTime : 0;
    const total = length ? W.utils.formatTime(length) : String(admins[i].trackDuration || '');
    el.querySelector('.audio-time').textContent = src && total ? `${W.utils.formatTime(now)} / ${total}` : '--:--';
    if (bar) bar.style.width = `${length ? now / length * 100 : 0}%`;
    if (range) { range.disabled = !length; range.value = length ? Math.round(now / length * 1000) : 0; }
  });
}
function stopTrack() { if (audio && !audio.paused) audio.pause(); }
function toggleTrack(i) {
  const src = trackSrcOf(i);
  if (!src) return;
  if (!audio) {
    audio = new Audio(); audio.preload = 'none';
    audio.addEventListener('play', () => { duck(true); paintAudio(); });
    ['pause', 'ended'].forEach(n => audio.addEventListener(n, () => { if (audio.paused || audio.ended) duck(false); paintAudio(); }));
    ['timeupdate', 'loadedmetadata'].forEach(n => audio.addEventListener(n, paintAudio));
    audio.addEventListener('error', () => { broken.add(track); track = -1; duck(false); paintAudio(); });
  }
  if (track === i && !audio.paused) { audio.pause(); return; }
  if (track !== i) { track = i; audio.src = src; }
  window.dispatchEvent(new CustomEvent('dealer:audio-play', { detail: { source: 'dossier' } }));
  const started = audio.play();
  if (started) started.catch(paintAudio); // ошибки файла ловит событие error
}
window.addEventListener('dealer:audio-play', e => { if (!e.detail || e.detail.source !== 'dossier') stopTrack(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopTrack(); });
const soundToggle = document.getElementById('sound-toggle');
if (soundToggle) soundToggle.addEventListener('click', () => { if (W.audio.isMuted) stopTrack(); });

function markSeen(i) { dots[i].classList.add('is-seen'); tabs[i].classList.add('is-seen'); }
function syncFocus() {
  cards.forEach((card, i) => card.querySelectorAll('button').forEach(b => {
    b.tabIndex = i === active && !!b.closest('.dealer-face--back') === isFlipped(i) ? 0 : -1;
  }));
}
function flip(i, on = !isFlipped(i)) {
  if (on === isFlipped(i)) return false;
  cards[i].firstElementChild.classList.toggle('is-flipped', on);
  if (on) markSeen(i);
  const inner = cards[i].firstElementChild;
  inner.classList.remove('is-glinting'); void inner.offsetWidth; inner.classList.add('is-glinting');
  syncFocus(); syncSeals();
  return true;
}
function toggleActive() { if (flip(active)) { cardSound(); haptic(10); } }
function setTilt(card, rx, ry, gx = 72, gy = 18) {
  card.style.setProperty('--tilt-x', `${rx.toFixed(2)}deg`); card.style.setProperty('--tilt-y', `${ry.toFixed(2)}deg`);
  card.style.setProperty('--gx', `${gx.toFixed(1)}%`); card.style.setProperty('--gy', `${gy.toFixed(1)}%`);
}
let tiltRaf = 0;
function resetTilt() { cancelAnimationFrame(tiltRaf); cards.forEach(c => setTilt(c, 0, 0)); }
function setActive(index, { silent = false } = {}) {
  const next = clamp(Math.trunc(index) || 0, 0, count - 1), changed = next !== active;
  if (changed) { flip(active, false); resetTilt(); stopTrack(); }
  active = next;
  cards.forEach((card, i) => {
    const offset = i - active, far = Math.abs(offset) > 2;
    card.style.setProperty('--offset', offset); card.style.setProperty('--abs-offset', Math.abs(offset));
    card.classList.toggle('is-active', offset === 0); card.classList.toggle('is-far', far); card.classList.toggle('is-near', Math.abs(offset) === 1);
    card.setAttribute('aria-hidden', String(far));
  });
  tabs.forEach((tab, i) => {
    tab.classList.toggle('is-active', i === active);
    tab.setAttribute('aria-selected', String(i === active)); tab.setAttribute('aria-pressed', String(i === active));
  });
  counter.textContent = `· ${pad(active + 1)} / ${pad(count)}`;
  rail.style.setProperty('--active-idx', active);
  syncFocus();
  if (changed && !silent) {
    cardSound(); haptic(8);
    hand.classList.add('is-shuffling'); clearTimeout(shuffleTimer);
    shuffleTimer = setTimeout(() => hand.classList.remove('is-shuffling'), 360);
  }
}

/* инспекция */
let photos = [], slide = 0, shown = 0, returnFocus = null, drag = null;
const viewport = document.getElementById('rooms-viewport');
const failed = new Set();
function setPhotoMode(has) {
  sheet.classList.toggle('has-photo', has); sheet.classList.toggle('is-no-photo', !has);
  if (!has) scroller.querySelectorAll('.inspect-gallery-bars, .inspect-photo-nav').forEach(el => el.remove());
}
function showSlide(k) {
  const box = scroller.querySelector('.inspect-media');
  slide = (k + photos.length) % photos.length;
  box.querySelectorAll(':scope > img').forEach(img => img.remove());
  const owner = shown, at = slide;
  addPhoto(box, portrait(photos[slide]), String(admins[shown].name || ''), () => {
    if (owner !== shown) return;
    failed.add(at);
    if (failed.size >= photos.length) setPhotoMode(false);
  });
  box.querySelectorAll('.inspect-gallery-bars i').forEach((bar, i) => bar.classList.toggle('is-active', i === slide));
}
function openInspect(i) {
  const a = admins[i];
  if (!a) return;
  const r = roleOf(a, i), url = normalizeUrl(a.telegram);
  shown = i; photos = photosOf(a);
  const gallery = photos.length > 1 ? `<div class="inspect-gallery-bars">${'<i></i>'.repeat(photos.length)}</div><div class="inspect-photo-nav"><button type="button" data-step="-1" aria-label="Предыдущее фото">←</button><button type="button" data-step="1" aria-label="Следующее фото">→</button></div>` : '';
  sheet.dataset.archetype = a.archetype || '';
  sheet.dataset.admin = a.id || '';
  const specs = (Array.isArray(a.specs) ? a.specs : []).slice(0, 3).map(s => `<div class="inspect-spec"><small>${esc(s.k)}</small><span class="inspect-spec-val">${esc(s.v).replace(/([\u4E00-\u9FFF]+)/g, '<span class="spec-kanji">$1</span>')}</span></div>`).join('');
  const points = (Array.isArray(a.rolePoints) ? a.rolePoints : []).slice(0, 3).map(t => `<div>${esc(t)}</div>`).join('');
  const player = audioHtml(a, i, ' inspect-audio', 28, '<input type="range" min="0" max="1000" value="0" aria-label="Позиция трека" disabled>');
  scroller.innerHTML = `<div class="inspect-media">${engraving(r, a)}<span class="inspect-daiji"><b>${r.daiji}</b>${esc(a.archetypeCode)}</span>${gallery}</div>
<div class="inspect-series"><span>ПЯТЬ ГРАНЕЙ JK · ${esc(a.archetypeCode)}</span>${status(a)}</div>
<h3 class="inspect-name">${esc(a.name)}</h3><div class="inspect-character">${esc(a.shadeTitle)}</div>
<div class="inspect-specs">${specs}</div><div class="inspect-points">${points}</div>${player}
${url && !/^https:\/\/t\.me\/?$/i.test(url) ? `<a class="inspect-tg-btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">НАПИСАТЬ В TELEGRAM</a>` : ''}
<div class="inspect-footer"><span>DEALER ARCHIVE // 07.07.2022 // ${pad(i + 1)}</span>${sealHtml(a)}</div>`;
  failed.clear(); setPhotoMode(photos.length > 0); paintAudio();
  if (photos.length) showSlide(0);
  markSeen(i); syncSeals(); cardSound(); haptic(10);
  returnFocus = document.activeElement;
  layer.classList.add('is-open'); layer.setAttribute('aria-hidden', 'false');
  viewport.inert = true; scroller.scrollTop = 0;
  layer.querySelector('.inspect-close').focus({ preventScroll: true });
}
function resetDrag() { drag = null; sheet.classList.remove('is-dragging'); sheet.style.transform = ''; }
function closeInspect() {
  resetDrag();
  if (!isOpen()) return;
  viewport.inert = false;
  if (layer.contains(document.activeElement)) document.activeElement.blur();
  if (returnFocus && returnFocus.tabIndex >= 0) returnFocus.focus({ preventScroll: true });
  layer.classList.remove('is-open'); layer.setAttribute('aria-hidden', 'true');
}
layer.addEventListener('click', e => {
  if (e.target.closest('.inspect-close, .inspect-backdrop')) return closeInspect();
  const play = e.target.closest('.pass-audio-btn');
  if (play) {
    if (play.classList.contains('is-pending')) { e.preventDefault(); e.stopPropagation(); }
    else toggleTrack(Number(play.closest('[data-track]').dataset.track));
    return;
  }
  const nav = e.target.closest('[data-step]');
  if (nav) showSlide(slide + Number(nav.dataset.step));
});
layer.addEventListener('input', e => {
  if (e.target.matches('.audio-line input') && audio && Number.isFinite(audio.duration)) audio.currentTime = e.target.value / 1000 * audio.duration;
});
sheet.addEventListener('touchstart', e => {
  drag = e.touches.length === 1 && narrow.matches && scroller.scrollTop <= 0
    ? { x: e.touches[0].clientX, y: e.touches[0].clientY, dy: 0, mode: 0 } : null;
}, { passive: true });
sheet.addEventListener('touchmove', e => {
  if (!drag) return;
  const dx = e.touches[0].clientX - drag.x, dy = e.touches[0].clientY - drag.y;
  if (!drag.mode) {
    if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
    drag.mode = dy > Math.abs(dx) ? 1 : -1;
  }
  if (drag.mode < 0) return;
  if (e.cancelable) e.preventDefault();
  drag.dy = Math.max(0, dy);
  sheet.classList.add('is-dragging'); sheet.style.transform = `translateY(${drag.dy}px)`;
}, { passive: false });
sheet.addEventListener('touchend', () => {
  const far = drag && drag.dy > 82;
  resetDrag();
  if (far) closeInspect();
});
sheet.addEventListener('touchcancel', resetDrag);

/* свайп, клик, тильт */
let start = null, justSwiped = false, swipeTimer = 0;
stage.addEventListener('pointerdown', e => {
  if (e.button > 0 || e.target.closest('.secret-seal')) return;
  start = { x: e.clientX, y: e.clientY, id: e.pointerId };
});
window.addEventListener('pointerup', e => {
  if (!start || e.pointerId !== start.id) return;
  const dx = e.clientX - start.x, dy = e.clientY - start.y;
  start = null;
  if (e.pointerType !== 'mouse') resetTilt();
  if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.25) {
    justSwiped = true; clearTimeout(swipeTimer);
    swipeTimer = setTimeout(() => { justSwiped = false; }, 260);
    setActive(active + (dx < 0 ? 1 : -1));
  }
});
window.addEventListener('pointercancel', () => { start = null; resetTilt(); });
hand.addEventListener('pointermove', e => {
  if (reduced.matches) return;
  const card = cards[active];
  if (e.pointerType !== 'mouse') return;
  if (!card.contains(e.target)) return resetTilt();
  cancelAnimationFrame(tiltRaf);
  const x = e.clientX, y = e.clientY;
  tiltRaf = requestAnimationFrame(() => {
    const box = card.getBoundingClientRect();
    const nx = clamp((x - box.left) / box.width, 0, 1), ny = clamp((y - box.top) / box.height, 0, 1);
    setTilt(card, (.5 - ny) * 14, (nx - .5) * 14, nx * 100, ny * 100);
  });
});
hand.addEventListener('pointerleave', resetTilt);
hand.addEventListener('click', e => {
  const play = e.target.closest('.pass-audio-btn');
  if (play) {
    e.preventDefault(); e.stopPropagation();
    if (!justSwiped && !play.classList.contains('is-pending')) toggleTrack(Number(play.closest('[data-track]').dataset.track));
    return;
  }
  if (justSwiped || e.target.closest('.pass-audio, .secret-seal, .pass-tg-link')) return;
  const card = e.target.closest('.dealer-card');
  if (!card) return;
  const i = Number(card.dataset.index);
  if (e.target.closest('.pass-expand-btn')) { if (i === active) openInspect(i); return; }
  if (i !== active) setActive(i); else toggleActive();
});
rail.addEventListener('click', e => {
  const tab = e.target.closest('.rail-tab');
  if (tab) setActive(Number(tab.dataset.index));
});
document.addEventListener('keydown', e => {
  if (W.getCurrentRoom() !== 'dossier' || (e.target.matches && e.target.matches('input, textarea'))) return;
  if (e.key === 'Escape') { if (isOpen()) closeInspect(); else flip(active, false); return; }
  if (isOpen()) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setActive(active + (e.key === 'ArrowLeft' ? -1 : 1)); }
  else if ((e.key === 'Enter' || e.key === ' ') && !(e.target.closest && e.target.closest('button, a'))) {
    e.preventDefault();
    if (!e.repeat) toggleActive();
  }
});

/* раздача */
const dealTimers = [];
let dealRaf = 0;
const later = (fn, ms) => dealTimers.push(setTimeout(fn, ms));
function stopDeal() {
  dealTimers.forEach(clearTimeout); dealTimers.length = 0;
  cancelAnimationFrame(dealRaf);
  hand.classList.remove('is-dealing', 'is-dealt');
}
function deal() {
  stopDeal();
  if (reduced.matches) { hand.classList.add('is-dealt'); return; }
  hand.classList.add('is-dealing');
  later(() => { // ждём, пока разъедутся створки сёдзи
    dealRaf = requestAnimationFrame(() => {
      dealRaf = requestAnimationFrame(() => {
        hand.classList.remove('is-dealing'); hand.classList.add('is-dealt');
        for (let k = 0; k < 4; k++) later(() => W.audio.playSfx('card'), k * 80);
        later(() => hand.classList.remove('is-dealt'), 1000);
      });
    });
  }, 520); // двери сёдзи открываются через 460ms после onRoomEnter
}

document.addEventListener('click', e => { // core.js собирает печать, здесь догоняем все копии
  if (e.target.closest('.secret-seal[data-seal="2"]')) setTimeout(syncSeals, 60);
}, true);
const preload = () => admins.forEach(a => photosOf(a).forEach(portrait));
(window.requestIdleCallback || (fn => setTimeout(fn, 500)))(preload);
setActive(active, { silent: true });
paintAudio();
W.onRoomEnter('dossier', () => { preload(); syncSeals(); deal(); });
W.onRoomLeave('dossier', () => {
  stopDeal(); closeInspect(); resetTilt(); stopTrack();
  hand.classList.remove('is-shuffling');
  cards.forEach((_, i) => flip(i, false));
  start = null;
});
})();
