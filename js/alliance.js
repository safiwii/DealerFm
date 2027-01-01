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
  b.dataset.id = i.id;
  b.setAttribute('aria-label', `${i.index} · ${i.name}`);
  for (const k of ['accent', 'secondary', 'ink', 'bg']) b.style.setProperty('--' + k, i.palette[k]);
  b.classList.toggle('is-lit', lit.has(i.id));
  nodes.get(i.id).push(b);
  return b;
}
function chochin(i) {
  const wrap = el('span', 'chochin-wrap'), body = el('span', 'chochin-body'), img = el('img', 'chochin-img');
  img.alt = '';
  img.decoding = 'async';
  img.addEventListener('error', () => { body.classList.add('is-no-tex'); img.remove(); }, { once: true });
  img.src = 'assets/alliances/chochin-base.png';
  add(body, img, el('i', 'chochin-tint'), el('i', 'chochin-core'), el('b', 'chochin-kanji', i.kanji));
  return add(wrap, el('i', 'chochin-bloom'), body);
}
function lantern(i) {
  const k = i.sky, b = item(i, 'lantern-slot d' + k.depth);
  if (k.x <= 28) b.classList.add('at-left');
  if (k.x >= 72) b.classList.add('at-right');
  Object.entries({ x: k.x + '%', y: k.y + 'px', dur: k.duration + 's', del: k.delay + 's' })
    .forEach(([name, value]) => b.style.setProperty('--' + name, value));
  const tag = add(el('span', 'lantern-ribbon'), el('small', '', i.index), el('b', '', i.name), el('i', 'al-spark'));
  return add(b, add(el('span', 'lantern-sway'), chochin(i), tag));
}
function beacon(i) {
  const b = item(i, 'project-beacon ' + i.id), wang = i.id === 'wang';
  const face = add(el('span', 'al-face'),
    add(el('span', 'al-meta'), el('span', '', wang ? '' : i.index), el('span', 'al-live', '● LIVE')),
    el('strong', '', i.name),
    add(el('span', 'al-meta'), el('span', '', wang ? 'PORTFOLIO · INK' : i.tags.join(' · ')), el('i', 'al-spark')));
  if (wang) return add(b, face, el('i', 'al-halftone'),
    add(el('span', 'al-stub'), el('small', '', i.index), el('span', 'al-seal', i.kanji)));
  return add(b, el('i', 'al-photo'), el('i', 'al-photo two'), el('i', 'al-tape'), face, el('span', 'al-seal', i.kanji));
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
const stage = el('div', 'al-stage'), video = el('video', 'al-bg-video');
video.muted = video.loop = video.playsInline = true;
video.disablePictureInPicture = true;
video.preload = 'metadata';
video.setAttribute('playsinline', '');
video.setAttribute('webkit-playsinline', '');
video.addEventListener('canplay', () => video.classList.add('is-ready'));
add(stage, video, el('div', 'al-veil'));
for (let n = 0; n < 9; n++) {
  const e = el('i', 'al-ember');
  e.style.cssText = `left:${(n * 37 + 7) % 96}%;top:${40 + (n * 23) % 60}%;animation-duration:${18 + n * 2}s;animation-delay:-${n * 3}s`;
  stage.append(e);
}
room.prepend(stage);
for (let r = 1; r <= 7; r++) sky.append(add(el('div', 'al-rowsky'), ...houses.filter(i => i.sky.row === r).map(lantern)));
const lounge = btn('al-next', '04 // LOUNGE · 02:14 НОЧЬ →'); lounge.dataset.goRoom = 'lounge';
add(pier, el('div', 'al-horizon', '水辺 · ПРИЧАЛ ПРОЕКТОВ (02 · LIVE)'), add(el('div', 'al-docks'), ...projects.map(beacon)), el('div', 'al-shore'));
const groups = [[`ДОМА · ${houses.length}`, houses], [`ПРОЕКТЫ · ${pad(projects.length)}`, projects]].map(([t, list]) => {
  const g = add(el('section'), el('h3', '', t), ...list.map(line)); index.append(g); return [g, list];
});
add(empty, el('div', '', 'ТИШИНА В ГАВАНИ · СОВПАДЕНИЙ НЕТ'), btn('', 'СБРОСИТЬ ПОИСК', reset));
empty.setAttribute('aria-live', 'polite');
mount.replaceChildren(top, add(el('div', 'al-wrap'), empty, sky, pier, index, lounge));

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
  mirror.textContent = input.value; top.classList.toggle('has-text', !!input.value); ice.style.width = input.value ? mirror.offsetWidth + 'px' : '0';
}
function markLit(id) {
  if (!nodes.has(id)) return;
  lit.add(id); try { localStorage.setItem(KEY, JSON.stringify([...lit])); } catch {}
  nodes.get(id).forEach(n => n.classList.add('is-lit')); updateCounter();
}
function select(i, trigger) {
  release();
  window.Telegram?.WebApp?.HapticFeedback?.impactOccurred?.('light');
  const wasLit = lit.has(i.id);
  markLit(i.id);
  api.onOpenItem?.(i, trigger, wasLit);
}
input.addEventListener('input', apply);
input.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  release();
  if (hits.length !== 1) return;
  const target = nodes.get(hits[0].id)[mode === 'sky' ? 0 : 1];
  // ждём, пока уедет клавиатура, и центрируем в свободной зоне под шапкой
  setTimeout(() => {
    const box = room.querySelector('.room-scroll'), view = box.getBoundingClientRect(), t = target.getBoundingClientRect();
    const free = view.height - top.offsetHeight;
    box.scrollTo({ top: box.scrollTop + t.top - view.top - top.offsetHeight - (free - t.height) / 2, behavior: 'smooth' });
  }, 260);
});
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
const vis = () => {
  room.classList.toggle('is-paused', document.hidden);
  if (document.hidden || calm) { video.pause(); return; }
  if (!video.src) video.src = 'assets/bg/alliance-harbor.mp4';
  video.play().catch(() => {});
};
W.onRoomEnter('alliance', () => { document.addEventListener('visibilitychange', vis); vis(); apply(); });
W.onRoomLeave('alliance', () => { document.removeEventListener('visibilitychange', vis); video.pause(); release(); });
new ResizeObserver(() => room.style.setProperty('--al-top-h', top.offsetHeight + 'px')).observe(top);
document.fonts?.ready.then(apply);
const api = window.DealerAlliance = { version: 1, getItems: () => items, getLitIds: () => [...lit], isLit: id => lit.has(id), markLit, updateCounter,
  getFilter: () => filter, getMode: () => mode, refresh: apply, onOpenItem: null,
  safeExternalUrl: u => u === '#' || /^https?:\/\//i.test(u) ? u : '#' };
updateCounter(); apply();
})();

/* Шаг 2: подлёт, коллекционная карточка, финал */
(() => {
'use strict';
const W = window.DealerWorld, api = window.DealerAlliance, room = document.getElementById('room-alliance');
if (!W || !api || !room || api.version === 2) return;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const button = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = room.querySelector('.room-scroll');
const serif = ['shoji-arch', 'shoji-browser', 'crest-stamp', 'editorial-bokeh', 'frost-shoji'];
let modal = null, opener = null, timer = 0, raf = 0, format = '4:5', finale = false;

const ripple = el('i', 'al-ripple');
room.querySelector('.al-stage').append(ripple);

let frame = 0;
box.addEventListener('scroll', () => {
  if (frame || calm) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const part = box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight);
    room.style.setProperty('--al-px', `${26 - 52 * part}px`);
  });
}, { passive: true });

function follow(url) {
  const u = api.safeExternalUrl(url || '#');
  if (u === '#' || u === 'https://t.me/') return W.toast('ССЫЛКА ГОТОВИТСЯ');
  const tg = window.Telegram?.WebApp;
  if (tg?.initData && u.startsWith('https://t.me/')) tg.openTelegramLink(u);
  else window.open(u, '_blank', 'noopener');
}

function build(i) {
  const project = i.type === 'project';
  const m = el('div', 'al-modal'), stage = el('div', 'al-card-stage');
  const card = el('article', project ? `al-card is-project ${i.id}` : 'al-card');
  for (const k of ['id', 'layout', 'artifact', 'texture']) card.dataset[k] = i[k];
  for (const k of ['accent', 'secondary', 'ink', 'bg']) card.style.setProperty('--' + k, i.palette[k]);
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'al-card-title');
  card.tabIndex = -1;

  const head = el('header'), close = button('al-x', '×', () => closeModal());
  close.setAttribute('aria-label', 'Закрыть');
  head.append(el('span', '', `DEALER × ${i.name}\n${i.index} · ${project ? '● LIVE' : 'ALLY'}`), el('b', '', i.kanji), close);

  const figure = el('figure'), img = el('img');
  figure.dataset.kanji = i.kanji;
  img.alt = i.name;
  img.addEventListener('error', () => { figure.classList.add('is-empty'); img.remove(); }, { once: true });
  img.src = i.avatar;
  figure.append(img);

  const title = el('h2', serif.includes(i.layout) ? 'is-serif' : '', i.name);
  title.id = 'al-card-title';

  const formats = el('div', 'al-actions');
  for (const f of ['4:5', '9:16']) {
    const b = button('al-format', f, () => {
      format = f;
      formats.querySelectorAll('.al-format').forEach(n => n.setAttribute('aria-pressed', n === b));
    });
    b.setAttribute('aria-pressed', f === format);
    formats.append(b);
  }
  for (const label of ['СОХРАНИТЬ', 'ПОДЕЛИТЬСЯ']) formats.append(button('', label, () => W.toast('ЭКСПОРТ PNG НА ШАГЕ 4')));

  const author = W.data.family?.links?.authorUrl || W.data.links?.authorUrl;
  card.append(head, figure, title, el('p', '', i.verdict), el('small', '', i.tags.join(' · ')),
    button('al-cta', i.ctaLabel, () => follow(i.url)), formats,
    button('al-author', 'by ST★R ↗', () => follow(author)),
    el('div', 'al-artifact-layer'), el('i', 'al-card-sweep'));
  stage.append(card);
  m.append(stage);
  m.addEventListener('click', e => { if (e.target === m || e.target === stage) closeModal(); });

  const rest = () => { cancelAnimationFrame(raf); card.style.transform = ''; };
  card.addEventListener('pointermove', e => {
    if (calm || e.pointerType === 'touch') return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const r = card.getBoundingClientRect();
      const x = ((e.clientY - r.top) / r.height - .5) * -18, y = ((e.clientX - r.left) / r.width - .5) * 18;
      card.style.transform = `rotateX(${x}deg) rotateY(${y}deg) scale(1.018)`;
    });
  }, { passive: true });
  for (const type of ['pointerleave', 'pointerup', 'pointercancel']) card.addEventListener(type, rest);

  let startX = 0, startY = null;
  card.addEventListener('touchstart', e => {
    startY = e.target.closest('button,a,input') || card.scrollTop > 0 ? null : e.touches[0].clientY;
    startX = e.touches[0].clientX;
  }, { passive: true });
  card.addEventListener('touchend', e => {
    if (startY === null) return;
    const t = e.changedTouches[0], dy = t.clientY - startY;
    if (dy > 78 && dy > Math.abs(t.clientX - startX) * 1.4) closeModal();
  }, { passive: true });
  return m;
}

function keys(e) {
  if (e.key === 'Escape') return closeModal();
  if (e.key !== 'Tab' || !modal) return;
  const list = [...modal.querySelectorAll('button')], at = list.indexOf(document.activeElement);
  e.preventDefault();
  list[(at + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
}

function show(i) {
  const m = modal = build(i);
  document.body.append(m);
  requestAnimationFrame(() => requestAnimationFrame(() => m.classList.add('is-visible')));
  m.querySelector('.al-card').focus({ preventScroll: true });
}

function open(i, trigger, wasLit) {
  if (modal || room.classList.contains('is-focus')) return;
  opener = trigger;
  const lit = new Set(api.getLitIds());
  if (!wasLit && api.getItems().every(x => lit.has(x.id))) finale = true;
  box.classList.add('is-modal-open');
  room.classList.add('is-focus');
  document.addEventListener('keydown', keys);
  if (calm || !trigger || trigger.classList.contains('al-row')) return show(i);

  const r = trigger.getBoundingClientRect(), o = room.getBoundingClientRect();
  trigger.classList.add('is-flying');
  const flight = trigger.cloneNode(true), ms = wasLit ? 270 : 500;
  flight.classList.remove('is-match', 'is-solo', 'is-dimmed', 'is-flying');
  flight.classList.add('al-flight', 'is-lit');
  flight.tabIndex = -1;
  Object.assign(flight.style, { left: `${r.left - o.left}px`, top: `${r.top - o.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  room.append(flight);
  const to = `translate3d(${o.width / 2 - (r.left - o.left) - r.width / 2}px, ${o.height / 2 - (r.top - o.top) - r.height / 2}px, 0) scale(1.38)`;
  const flash = `brightness(1.35) drop-shadow(0 0 6px ${trigger.style.getPropertyValue('--accent')})`;
  flight.animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: to, filter: 'brightness(1)', offset: .8 }, { transform: to, filter: flash }],
    { duration: ms, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
  timer = setTimeout(() => { flight.remove(); show(i); }, ms);
}

function closeModal(silent) {
  const m = modal;
  modal = null;
  clearTimeout(timer);
  cancelAnimationFrame(raf);
  document.removeEventListener('keydown', keys);
  room.querySelector('.al-flight')?.remove();
  const source = opener;
  opener = null;
  const restore = () => {
    if (!modal && !room.classList.contains('is-focus')) {
      source?.classList.remove('is-flying');
      source?.focus({ preventScroll: true });
    }
  };
  box.classList.remove('is-modal-open');
  room.classList.remove('is-focus');
  if (!m) restore();
  else {
    m.classList.remove('is-visible');
    setTimeout(() => { m.remove(); restore(); }, 180);
  }
  if (!finale || !m || silent === true) return;
  finale = false;
  setTimeout(() => {
    ripple.classList.remove('is-on');
    void ripple.offsetWidth;
    ripple.classList.add('is-on');
    api.onFinale?.();
    W.toast(`ВСЕ ОГНИ ЗАЖЖЕНЫ · ${api.getItems().length}/${api.getItems().length}`);
  }, 240);
}

W.onRoomLeave('alliance', () => closeModal(true));

const idle = window.requestIdleCallback, warm = [];
let warmId = 0;
W.onRoomEnter('alliance', () => {
  if (warm.length) return;
  const load = () => api.getItems().forEach(i => {
    if (!i.avatar) return;
    const img = new Image();
    img.src = i.avatar;
    warm.push(img);
  });
  warmId = idle ? idle(load, { timeout: 2000 }) : setTimeout(load, 400);
});
W.onRoomLeave('alliance', () => {
  if (!warmId) return;
  if (idle) cancelIdleCallback(warmId);
  else clearTimeout(warmId);
  warmId = 0;
});

Object.assign(api, {
  version: 2,
  onOpenItem: open,
  closeModal,
  getSelectedFormat: () => format,
  openItem(id) {
    const i = api.getItems().find(x => x.id === id);
    if (!i) return;
    const wasLit = api.isLit(id);
    api.markLit(id);
    open(i, null, wasLit);
  }
});
})();

/* Звук: вода у пирса, редкий фурин, тембры открытия, колокол 15/15 */
(() => {
'use strict';
const W = window.DealerWorld, api = window.DealerAlliance, audio = W?.audio;
if (!audio?.context || !api) return;
const NOTES = [1174.7, 1318.5, 1568, 1760, 1975.5]; // D6 E6 G6 A6 B6
let bed = null, furinTimer = 0, inside = false;
const live = () => inside && !document.hidden && !audio.isMuted;

function ring(freq, peak, dur, { type = 'sine', to = freq, attack = .008 } = {}) {
  const ctx = audio.context(), t = ctx.currentTime;
  const osc = ctx.createOscillator(), amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t + dur * .6);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(peak, t + attack);
  amp.gain.exponentialRampToValueAtTime(.0001, t + dur);
  osc.connect(amp);
  amp.connect(audio.out);
  osc.onended = () => amp.disconnect();
  osc.start(t);
  osc.stop(t + dur + .05);
}

function burst(type, freq, peak, dur) {
  const ctx = audio.context();
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * peak;
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
  src.buffer = buffer;
  filter.type = type;
  filter.frequency.value = freq;
  src.connect(filter);
  filter.connect(audio.out);
  src.onended = () => filter.disconnect();
  src.start();
}

const TIMBRES = {
  gold() { ring(520, .16, .7); ring(1040, .05, .6); },
  chrome() { burst('bandpass', 3200, .35, .03); ring(1680, .09, .14, { attack: .002 }); },
  ember() {
    ring(145, .34, .22, { to: 68, attack: .003 });
    ring(290, .08, .16, { type: 'triangle', to: 136, attack: .003 }); // слышно на динамике телефона
    burst('lowpass', 500, .3, .09);
  }
};

function chime() {
  const f = NOTES[Math.floor(Math.random() * NOTES.length)];
  const level = .032 + Math.random() * .014, tail = 2.4 + Math.random() * .8;
  ring(f, level, tail);
  ring(f * 2.756, level * .34, tail * .6);
  ring(f * 5.4, level * .12, tail * .35);
}

function schedule() {
  clearTimeout(furinTimer);
  furinTimer = setTimeout(() => {
    if (!live()) return;
    chime();
    schedule();
  }, 9000 + Math.random() * 9000);
}

function buildWater() {
  const ctx = audio.context();
  if (!ctx) return;
  const LEVEL = 2.4; // общая громкость воды
  const gain = (value, to) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g; };
  const lowpass = (freq, q) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q; return f; };
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0, peak = 0;
  for (let i = 0; i < data.length; i++) {
    last = (last + .02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last;
  }
  const drift = data[data.length - 1] - data[0];
  for (let i = 0; i < data.length; i++) {
    data[i] -= drift * i / data.length;
    peak = Math.max(peak, Math.abs(data[i]));
  }
  for (let i = 0; i < data.length; i++) data[i] *= .9 / peak;

  bed = gain(0, audio.out);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const first = lowpass(170, .55), second = lowpass(250, .5);
  const swell = gain(.0285, gain(LEVEL, bed));
  src.connect(first);
  first.connect(second);
  second.connect(swell);
  for (const [rate, depth] of [[.09, .011], [.052, .0055]]) { // дыхание .012 - .045
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    lfo.connect(gain(depth, swell.gain));
    lfo.start();
  }
  src.start();
}

function fade(to, seconds) {
  if (!bed) return;
  const t = audio.context().currentTime, p = bed.gain;
  p.cancelScheduledValues(t);
  p.setValueAtTime(p.value, t);
  p.linearRampToValueAtTime(to, t + seconds);
}

function sync() {
  clearTimeout(furinTimer);
  if (!live()) return fade(0, .7);
  if (!bed) buildWater();
  fade(1, .7);
  schedule();
}

W.onRoomEnter('alliance', () => {
  inside = true;
  audio.setAmbientDuck(.1);
  document.addEventListener('visibilitychange', sync);
  sync();
});
W.onRoomLeave('alliance', () => {
  inside = false;
  audio.setAmbientDuck(1);
  document.removeEventListener('visibilitychange', sync);
  sync();
});

const button = document.getElementById('sound-toggle');
if (button) {
  button.addEventListener('click', () => {
    if (!inside) return;
    const ctx = audio.context();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  });
  new MutationObserver(sync).observe(button, { attributes: true, attributeFilter: ['class', 'aria-pressed'] });
}

const openCard = api.onOpenItem;
api.onOpenItem = (item, trigger, wasLit) => {
  if (!audio.isMuted) TIMBRES[item.sound]?.();
  openCard?.(item, trigger, wasLit);
};
api.onFinale = () => {
  if (audio.isMuted) return;
  ring(165, .22, 3.5, { attack: .02 });
  ring(330, .12, 3.2, { attack: .02 });
  ring(440, .07, 2.8, { attack: .02 });
};
})();
