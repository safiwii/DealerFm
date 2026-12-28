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
  OWN: ['主', '壱', '<path d="M6 34 8 14l9 8 7-14 7 14 9-8 2 20ZM10 39h28M24 23l4 5-4 5-4-5Z"/>'],
  CHAT: ['談', '弐', '<path d="M24 12v24M18 16a11 11 0 0 0 0 16M30 16a11 11 0 0 1 0 16M11 10a20 20 0 0 0 0 28M37 10a20 20 0 0 1 0 28"/>'],
  UNION: ['縁', '参', '<circle cx="18" cy="24" r="12"/><circle cx="30" cy="24" r="12"/><path d="m24 19 3 5-3 5-3-5Z"/>'],
  INFO: ['録', '肆', '<path d="M5 24q19-17 38 0-19 17-38 0ZM5 12V5h7M36 5h7v7M43 36v7h-7M12 43H5v-7"/><circle cx="24" cy="24" r="6"/>'],
  INTER: ['遊', '伍', '<path d="M24 3q2 19 21 21-19 2-21 21-2-19-21-21 19-2 21-21ZM12 12l6 6M36 12l-6 6M12 36l6-6M36 36l-6-6"/>']
};
const roleOf = (a, i) => {
  const [kanji, daiji, path] = ROLES[String(a.role).toUpperCase()] || ['家', ['壱', '弐', '参', '肆', '伍'][i % 5], '<path d="m24 6 14 18-14 18-14-18Z"/>'];
  return { kanji, daiji, path };
};
const rings = (x, y, from, step, n) => Array.from({ length: n }, (_, k) => `<circle cx="${x}" cy="${y}" r="${from + k * step}"/>`).join('');
const GUILLOCHE = `<svg class="engraving-guilloche" viewBox="0 0 300 435" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${rings(300, 0, 36, 18, 11)}${rings(0, 435, 40, 14, 10)}<path d="M0 70 300 250M0 100 300 280M0 130 300 310M150 0v435"/></svg>`;
const engraving = r => `<div class="card-engraving">${GUILLOCHE}<span class="engraving-halftone"></span><span class="engraving-kanji" aria-hidden="true">${r.kanji}</span><span class="engraving-emblem"><svg viewBox="0 0 48 48" stroke-width="0.7" aria-hidden="true">${r.path}</svg></span><span class="engraving-frame"></span></div>`;
const wave = (i, w, h) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M0 ${h / 2}${Array.from({ length: Math.floor(w / 4) }, (_, k) => `L${k * 4 + 2} ${(h / 2 + (k % 2 ? 1 : -1) * ((k * 7 + i * 5) % 9) / 9 * (h / 2 - 1)).toFixed(1)}`).join('')}L${w} ${h / 2}"/></svg>`;
const status = a => a.status === 'active'
  ? '<span class="card-status is-active"><i></i>АКТИВ</span>'
  : '<span class="card-status is-rest"><i></i>РЕСТ</span>';
const sealFound = () => W.seals.has(2);
const sealHtml = a => a.hasSecretSeal === true
  ? `<button class="secret-seal${sealFound() ? ' is-found' : ''}" data-seal="2" type="button" aria-label="Скрытая печать 2"><svg viewBox="0 0 18 18"><path d="M9 1v16M2 5l14 8M16 5 2 13M9 5l3.5 4L9 13 5.5 9Z"/></svg></button>` : '';
const photosOf = a => (Array.isArray(a.photos) ? a.photos : []).filter(p => typeof p === 'string' && p.trim());
function addPhoto(box, src, alt) {
  const img = new Image();
  img.className = 'card-photo'; img.alt = alt; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
  img.style.cssText = 'opacity:0;transition:opacity .4s,filter .6s';
  img.addEventListener('load', () => { img.style.opacity = '1'; }, { once: true });
  img.addEventListener('error', () => img.remove(), { once: true }); // под ним остаётся гравюра
  img.src = src; box.appendChild(img);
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

const cardHtml = (a, i) => {
  const r = roleOf(a, i), no = pad(i + 1);
  const identity = `<span class="card-role-label">${esc(a.roleLabel)}</span><span class="card-name">${esc(a.name)}</span><span class="card-character">${esc(a.character)}</span>`;
  return `<article class="dealer-card" data-index="${i}" style="--i:${i};--deal-delay:${i * 55}ms" aria-label="${esc(a.name)}, ${esc(a.role)}"><div class="dealer-card-inner">
<div class="dealer-face dealer-face--front"><div class="card-artwork">${engraving(r)}</div><div class="card-foil"></div><div class="card-rim"></div>
<div class="card-top"><span class="card-daiji"><b>${r.daiji}</b><span>${no} / ${esc(a.role)}</span></span>${status(a)}</div>
<div class="card-bottom">${identity}<span class="card-barcode" data-bars="${i}">DF-${esc(year)} // ${no}-${esc(a.role)}</span><button class="card-flip-trigger" type="button">ПРОПУСК ↻</button></div></div>
<div class="dealer-face dealer-face--back"><span class="pass-notch"></span>
<div class="pass-header"><span>ALL ACCESS // EST. ${esc(year)}</span><span class="pass-kanji-seal">${r.kanji}</span></div>
<div class="pass-identity">${identity}${status(a)}</div>
${a.quote ? `<div class="pass-quote">«${esc(a.quote)}»</div>` : ''}
${a.track ? `<div class="pass-track">${wave(i, 34, 12)}<span>${esc(a.track)}</span></div>` : ''}
<div class="pass-actions"><button class="pass-expand-btn" type="button">ПОЛНОЕ ДОСЬЕ →</button><button class="pass-unflip-btn" type="button" aria-label="Перевернуть обратно">↻</button></div>
<div class="pass-footer"><span class="card-barcode" data-bars="${i}">DF-${esc(year)} // ${no}</span>${sealHtml(a)}</div></div>
</div></article>`;
};

mount.innerHTML = `<div class="dossier-shell">
<div class="dossier-meta-bar"><span class="dossier-counter" aria-live="polite"></span><span class="dossier-inspect-dots" aria-hidden="true">${'<i></i>'.repeat(count)}</span><span class="dossier-hint">СВАЙП · ТАП ДЛЯ ПЕРЕВОРОТА</span></div>
<div class="dossier-stage"><div class="dossier-spotlight" aria-hidden="true"></div><div class="dealer-hand">${admins.map(cardHtml).join('')}</div></div>
<div class="dossier-rail" role="tablist">${admins.map((a, i) => `<button class="rail-tab" type="button" role="tab" data-index="${i}"><b>${pad(i + 1)}</b><span>${esc(a.role)}</span></button>`).join('')}<span class="rail-indicator"></span></div></div>`;

const $ = s => mount.querySelector(s), $$ = s => [...mount.querySelectorAll(s)];
const stage = $('.dossier-stage'), hand = $('.dealer-hand'), rail = $('.dossier-rail'), counter = $('.dossier-counter');
const cards = $$('.dealer-card'), tabs = $$('.rail-tab'), dots = $$('.dossier-inspect-dots i');
rail.style.gridTemplateColumns = `repeat(${count},1fr)`;
$('.rail-indicator').style.width = `${100 / count}%`;
cards.forEach((card, i) => {
  const src = photosOf(admins[i])[0];
  if (src) addPhoto(card.querySelector('.card-artwork'), src, String(admins[i].name || ''));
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
  if (changed) { flip(active, false); resetTilt(); }
  active = next;
  cards.forEach((card, i) => {
    const offset = i - active, far = Math.abs(offset) > 2;
    card.style.setProperty('--offset', offset); card.style.setProperty('--abs-offset', Math.abs(offset));
    card.classList.toggle('is-active', offset === 0); card.classList.toggle('is-far', far);
    card.setAttribute('aria-hidden', String(far));
  });
  tabs.forEach((tab, i) => {
    tab.classList.toggle('is-active', i === active);
    tab.setAttribute('aria-selected', String(i === active)); tab.setAttribute('aria-pressed', String(i === active));
  });
  counter.textContent = `РУКА · ${pad(active + 1)} / ${pad(count)}`;
  rail.style.setProperty('--active-idx', active);
  syncFocus();
  if (changed && !silent) { cardSound(); haptic(8); }
}

/* инспекция */
let photos = [], slide = 0, shown = 0, returnFocus = null, drag = null;
const viewport = document.getElementById('rooms-viewport');
function showSlide(k) {
  const box = scroller.querySelector('.inspect-media');
  slide = (k + photos.length) % photos.length;
  box.querySelectorAll(':scope > img').forEach(img => img.remove());
  addPhoto(box, photos[slide], String(admins[shown].name || ''));
  box.querySelectorAll('.inspect-gallery-bars i').forEach((bar, i) => bar.classList.toggle('is-active', i === slide));
}
function openInspect(i) {
  const a = admins[i];
  if (!a) return;
  const r = roleOf(a, i), url = normalizeUrl(a.telegram);
  shown = i; photos = photosOf(a);
  const gallery = photos.length > 1 ? `<div class="inspect-gallery-bars">${'<i></i>'.repeat(photos.length)}</div><div class="inspect-photo-nav"><button type="button" data-step="-1" aria-label="Предыдущее фото">←</button><button type="button" data-step="1" aria-label="Следующее фото">→</button></div>` : '';
  scroller.innerHTML = `<div class="inspect-media">${engraving(r)}${gallery}</div>
<div class="inspect-role"><span>${esc(a.roleLabel)} · ${esc(a.role)}</span><span class="inspect-kanji">${r.kanji}</span>${status(a)}</div>
<h3 class="inspect-name">${esc(a.name)}</h3><div class="inspect-character">${esc(a.character)}</div>
${a.quote ? `<blockquote class="inspect-quote">${esc(a.quote)}</blockquote>` : ''}${a.bio ? `<p class="inspect-bio">${esc(a.bio)}</p>` : ''}
${a.track ? `<div class="inspect-track"><span class="inspect-track-label">ТРЕК ДОМА</span>${wave(i, 200, 16)}<span>${esc(a.track)}</span></div>` : ''}
${url && !/^https:\/\/t\.me\/?$/i.test(url) ? `<a class="inspect-tg-btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">НАПИСАТЬ В TELEGRAM</a>` : ''}
<div class="inspect-footer"><span>DEALER ARCHIVE // EST. ${esc(year)} // ${pad(i + 1)}</span>${sealHtml(a)}</div>`;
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
  const nav = e.target.closest('[data-step]');
  if (nav) showSlide(slide + Number(nav.dataset.step));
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
  if (e.pointerType !== 'mouse') {
    if (start) setTilt(card, 0, clamp((e.clientX - start.x) / 10, -7, 7));
    return;
  }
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
  if (justSwiped || e.target.closest('.secret-seal, .pass-tg-link')) return;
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
        for (let k = 0; k < 4; k++) later(() => W.audio.playSfx('card'), k * 75);
        later(() => hand.classList.remove('is-dealt'), 950);
      });
    });
  }, 460);
}

setActive(active, { silent: true });
W.onRoomEnter('dossier', () => { syncSeals(); deal(); });
W.onRoomLeave('dossier', () => {
  stopDeal(); closeInspect(); resetTilt();
  cards.forEach((_, i) => flip(i, false));
  start = null;
});
})();
