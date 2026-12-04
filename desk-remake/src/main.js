import './style.css';

import * as THREE from 'three';
import { YEARS, LETTERS } from './data/years.js';
import { createStage, VIEWS, QUALITY } from './scene/stage.js';
import { buildRoom, DESK } from './scene/room.js';
import { createWindowManager, createFx } from './ui/windows.js';
import { yearSheet, timelineSheet, planSheet, notesSheet, settingsSheet, helpSheet, letterSheet } from './ui/sheets.js';
import { createConsole } from './ui/console.js';
import { TOOL_ICONS } from './ui/icons.js';
import { initAudio, sfx, setVolume, setAmbient } from './audio.js';
import { tween, ease, wait, setMotionScale, lerp } from './tween.js';

const $ = (s) => document.querySelector(s);
const body = document.body;

// ——— Réglages, gardés d'une visite à l'autre ———
const SKEY = 'mfp-reglages';
const coarse = matchMedia('(pointer: coarse)').matches;
const settings = {
  quality: 'auto', // s'adapte à la machine et au framerate
  volume: 0.7,
  ambient: true,
  lamp: 0.82,
  neon: 0.22,
  bloom: false,
  parallax: !coarse,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
try {
  Object.assign(settings, JSON.parse(localStorage.getItem(SKEY) || '{}'));
} catch {
  /* première visite */
}
let saveTimer;
const flushSettings = () => {
  try {
    localStorage.setItem(SKEY, JSON.stringify(settings));
  } catch {
    /* stockage indisponible */
  }
};
const saveSettings = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSettings, 250);
};
addEventListener('pagehide', flushSettings);

// ——— Chargement ———
const loader = {
  pct: $('#loader .ld-pct'),
  arc: $('#loader .ld-arc'),
  step: $('#loader .ld-step'),
  shown: 0,
  set(p, text) {
    this.shown = Math.max(this.shown, p); // la barre ne recule jamais
    this.pct.textContent = Math.round(this.shown);
    this.arc.style.strokeDashoffset = String(327 * (1 - this.shown / 100));
    if (text) this.step.textContent = text;
  },
};
// Yield au navigateur pour qu'il peigne la barre entre deux étapes lourdes.
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

let stage;
let room;
let wm;
let fx;
let cp;
let lampOn = true;
let lampLevel = 0; // 0..1, l'allumage animé
let neonLevel = 1;
let busy = false;
let drawerOpen = false;
let visited = false;
let autoNoticed = false;

async function boot() {
  loader.set(3, 'Chargement des caractères…');
  await Promise.race([
    document.fonts.load('400 20px "JetBrains Mono"'),
    wait(1000),
  ]);
  loader.set(8, 'Mise en place de la pièce…');
  await frame();
  stage = createStage($('#stage'));
  // La construction de la pièce rend la main à chaque étape : la barre avance pour de vrai.
  room = await buildRoom(stage.scene, {
    collections: YEARS,
    onStep: async (frac, label) => {
      loader.set(10 + frac * 72, label);
      await frame();
    },
  });
  stage.useSpot(room.lamp.spot);
  loader.set(84, 'Réglage de la lumière…');
  await frame();
  applyAll();
  setLamp(0, true);
  stage.setPickables([...room.books, room.consoleG, room.postG, room.drawer, room.globe, room.clockGroup, ...room.lampParts]);
  stage.onTick((t, dt, view) => {
    room.update(t, dt, view);
    cp?.tick(t, view === 'console');
    return tickBooks(dt);
  });
  stage.onQualityChange((lvl, req) => {
    body.dataset.level = lvl;
    setNeon(neonLevel);
    syncBloom();
    cp?.sync();
    // Un mot discret la première fois que l'auto descend d'un cran.
    if (req === 'auto' && (lvl === 'basse' || lvl === 'plate') && !autoNoticed) {
      autoNoticed = true;
      toast('Graphismes ajustés', 'Passés en « ' + QUALITY[lvl].label + ' » pour rester fluide. Modifiable au pupitre.');
    }
  });
  loader.set(90, 'Compilation des matériaux…');
  await frame();
  await stage.compile();
  await frame();
  loader.set(96, 'Ouverture des portes…');
  stage.start();
  if (import.meta.env.DEV) window.__mfp = { stage, room, THREE };
  fx = createFx($('#fx'));
  wm = createWindowManager({ layer: $('#sheets'), packets: $('#packets'), fx });
  cp = createConsole({ root: $('#console-panel'), ctl, QUALITY, stage });
  wireUI();
  await frame();
  loader.set(100, 'Bienvenue.');
  await wait(220);
  $('#loader').classList.add('done');
  setTimeout(() => $('#loader').remove(), 1000);
  body.dataset.view = 'door';
  body.dataset.level = stage.level;
  doorClock();
}

// ——— Contrôles exposés aux feuilles et au pupitre ———
const ctl = {
  settings,
  QUALITY,
  set(key, value) {
    settings[key] = value;
    saveSettings();
    apply(key);
    cp?.sync();
  },
  lock: () => lock(),
  shutdown: () => shutdown(),
  get lampOn() {
    return lampOn;
  },
};

function apply(key) {
  switch (key) {
    case 'quality':
      stage.setQuality(settings.quality);
      syncBloom();
      break;
    case 'volume':
      setVolume(settings.volume);
      break;
    case 'ambient':
      setAmbient(settings.ambient);
      break;
    case 'lamp':
      setLamp(lampLevel, true);
      break;
    case 'neon':
    case 'bloom':
      setNeon(neonLevel);
      syncBloom();
      break;
    case 'reduced':
      setMotionScale(settings.reduced ? 0.3 : 1);
      body.classList.toggle('reduced', settings.reduced);
      break;
    case 'parallax':
      stage.parallax.enabled = settings.parallax;
      break;
  }
  stage.invalidate();
}
function applyAll() {
  ['quality', 'volume', 'ambient', 'neon', 'reduced', 'parallax'].forEach(apply);
}
// Le niveau décide si la lueur existe ; l'utilisateur peut la couper, et le curseur la dose.
function syncBloom() {
  stage.bloom.enabled = settings.bloom && stage.quality.bloom > 0;
}

function setLamp(level, instant) {
  lampLevel = level;
  const k = (lampOn ? 1 : 0) * level;
  const l = 0.12 + settings.lamp * 1.1;
  room.lamp.spot.intensity = room.lamp.base * l * k;
  room.lamp.ring.emissiveIntensity = 0.15 + 4 * k * (0.4 + settings.lamp * 0.6);
  room.lamp.disc.emissiveIntensity = 0.05 + 1.4 * k * settings.lamp;
  if (!instant) return;
}
function rampLamp(to, dur = 1400) {
  const from = lampLevel;
  return tween({ dur, easing: ease.inOutSine, update: (k) => { setLamp(lerp(from, to, k)); stage.bumpShadow(); } });
}
function setNeon(level) {
  neonLevel = level;
  const k = level * (0.25 + settings.neon * 1.1);
  room.accents.forEach((m, i) => (m.emissiveIntensity = [1.7, 1.2, 1.8][i] * k));
  // La force du bloom part de celle du niveau, dosée par le réglage « néons ».
  stage.bloom.strength = (stage.quality.bloom || 0) * (0.55 + settings.neon * 0.9);
}

// ——— Points de vue ———
async function go(view, { dur } = {}) {
  if (stage.view === view && body.dataset.view === view) return;
  if (view !== 'desk' && drawerOpen) closeDrawer();
  body.dataset.view = view;
  sfx.whoosh();
  hideTip();
  hidePreview();
  await stage.flyTo(view, { dur: dur ?? (view === 'desk' || stage.view === 'desk' ? 1000 : 1300) });
}

// ——— Livres : survol et prise ———
let hovered = null;
function tickBooks(dt) {
  let changed = false;
  for (const b of room.allBooks) {
    if (b.userData.flying) {
      changed = true;
      continue;
    }
    const want = hovered?.object === b && stage.view === 'shelf' ? 0.06 : 0;
    const out = b.userData.out || 0;
    if (out === want) continue;
    b.userData.out = Math.abs(want - out) < 0.0001 ? want : lerp(out, want, Math.min(1, dt * 14));
    b.position.copy(b.userData.home.pos);
    b.position.z += b.userData.out;
    changed = true;
  }
  if (changed) stage.bumpShadow();
  return changed;
}

// Orientation d'un livre couché sur le bureau : couverture vers le haut, dos à gauche.
const LYING = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)));

async function takeBook(book, makeSpec) {
  if (busy) return;
  const spec = makeSpec();
  if (wm.get(spec.id)) {
    if (stage.view !== 'desk') await go('desk');
    wm.open(spec);
    return;
  }
  if (settings.reduced) {
    if (stage.view !== 'desk') await go('desk', { dur: 500 });
    wm.open(spec);
    return;
  }
  busy = true;
  body.classList.add('busy');
  hideTip();
  try {
    if (stage.view !== 'shelf') {
      await go('shelf', { dur: 900 });
      await wait(120);
    }
    book.userData.flying = true;
    const { t } = book.userData.size;
    const p0 = book.position.clone();
    const q0 = book.quaternion.clone();
    // Le livre sort du rayonnage…
    sfx.bookOut();
    await tween({ dur: 380, easing: ease.out, update: (k) => book.position.set(p0.x, p0.y + 0.02 * k, p0.z + 0.3 * k) });
    // …puis il est porté jusqu'au bureau pendant que l'on baisse les yeux.
    const p1 = book.position.clone();
    const p2 = new THREE.Vector3(0.05, DESK.y + t / 2 + 0.002, 0.02);
    const ctrl = new THREE.Vector3((p1.x + p2.x) / 2, Math.max(p1.y, p2.y) + 0.25, (p1.z + p2.z) / 2 + 0.25);
    const q1 = LYING;
    body.dataset.view = 'desk';
    sfx.whoosh();
    await Promise.all([
      stage.flyTo('desk', { dur: 1150 }),
      tween({
        dur: 1150,
        easing: ease.inOut,
        update: (k) => {
          const a = (1 - k) * (1 - k);
          const b = 2 * (1 - k) * k;
          const c = k * k;
          book.position.set(a * p1.x + b * ctrl.x + c * p2.x, a * p1.y + b * ctrl.y + c * p2.y, a * p1.z + b * ctrl.z + c * p2.z);
          book.quaternion.slerpQuaternions(q0, q1, ease.inOut(Math.min(1, k * 1.25)));
        },
      }),
    ]);
    sfx.bookDown();
    await wait(80);
    // La couverture s'ouvre, et la feuille en sort.
    sfx.bookOpen();
    const cover = book.userData.cover;
    await tween({ dur: 520, easing: ease.out, update: (k) => (cover.rotation.y = -Math.PI * 0.97 * k) });
    const rect = stage.screenRect(book);
    wm.open(spec, { fromRect: rect });
    await wait(260);
    // Le livre retourne à sa place (hors de vue).
    book.visible = false;
    stage.bumpShadow();
    await wait(500);
    cover.rotation.y = 0;
    book.position.copy(book.userData.home.pos);
    book.quaternion.copy(book.userData.home.quat);
    book.userData.out = 0;
    book.userData.flying = false;
    book.visible = true;
    stage.bumpShadow();
  } finally {
    busy = false;
    body.classList.remove('busy');
  }
}

function openYear(volume) {
  const book = room.books[YEARS.indexOf(volume)];
  return takeBook(book, () => yearSheet(volume, { years: YEARS, onOpenYear: openYear }));
}
function openTimeline() {
  return openOnDesk(timelineSheet(YEARS, { onOpenYear: openYear }));
}

async function openOnDesk(spec, fromEl) {
  const r = fromEl?.getBoundingClientRect();
  if (stage.view !== 'desk') await go('desk');
  return wm.open(spec, r ? { fromRect: r } : {});
}

// ——— Tiroir ———
function openDrawer() {
  if (drawerOpen || busy) return;
  if (stage.view !== 'desk') go('desk');
  drawerOpen = true;
  body.classList.add('drawer-open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  sfx.drawerOut();
  const z0 = room.drawer.position.z;
  tween({ dur: 520, easing: ease.out, update: (k) => { room.drawer.position.z = lerp(z0, 0.32, k); stage.bumpShadow(); } });
}
function closeDrawer() {
  if (!drawerOpen) return;
  drawerOpen = false;
  body.classList.remove('drawer-open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  sfx.drawerIn();
  const z0 = room.drawer.position.z;
  tween({ dur: 420, easing: ease.in, update: (k) => { room.drawer.position.z = lerp(z0, 0, k); stage.bumpShadow(); } });
}
const toggleDrawer = () => (drawerOpen ? closeDrawer() : openDrawer());

async function useTool(name, el) {
  closeDrawer();
  const map = {
    frise: () => timelineSheet(YEARS, { onOpenYear: openYear }),
    plan: () => planSheet(YEARS, { onOpenYear: openYear }),
    carnet: () => notesSheet(),
    guide: () => helpSheet(),
    reglages: () => settingsSheet(ctl),
  };
  if (name === 'sortie') return lock();
  await wait(140);
  openOnDesk(map[name](), el);
}

// ——— Courrier ———
const letters = [];
let letterSeq = 0;
function scheduleLetters() {
  LETTERS.forEach((l) => setTimeout(() => deliver(l), l.delay + 2200));
}
function deliver(l) {
  const letter = { ...l, id: ++letterSeq, at: new Date(), read: false };
  letters.unshift(letter);
  // Une capsule descend le tube pneumatique.
  const cap = room.capsule;
  cap.visible = true;
  tween({ dur: 700, easing: ease.in, update: (k) => (cap.position.y = lerp(0.95, 0.3, k)) }).then(() => {
    cap.visible = false;
    sfx.letterDrop();
  });
  setTimeout(() => sfx.chime(), 650);
  renderPost();
  toast('Nouveau courrier', letter.subject, () => readLetter(letter));
}
function unread() {
  return letters.filter((l) => !l.read).length;
}
function renderPost() {
  const n = unread();
  room.setPostPulse(n > 0);
  stage.invalidate();
  const badge = $('#hud-unread');
  badge.hidden = n === 0;
  badge.textContent = n;
  $('.pb-count').textContent = `${letters.length} lettre${letters.length > 1 ? 's' : ''} · ${n} non lue${n > 1 ? 's' : ''}`;
  $('.pb-empty').hidden = letters.length > 0;
  $('.pb-letters').innerHTML = letters
    .map(
      (l, i) => `<li style="--i:${i}"><button type="button" class="envelope${l.read ? ' read' : ''}" data-id="${l.id}">
        <span class="env-flap"></span><span class="env-from">${l.from}</span><span class="env-subj">${l.subject}</span>
        <span class="env-time">${l.at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span></button></li>`
    )
    .join('');
}
async function readLetter(letter, el) {
  letter.read = true;
  renderPost();
  sfx.click();
  await openOnDesk(letterSheet(letter), el);
}

// ——— Entrée et sortie par la porte ———
function doorClock() {
  const el = $('.door-time');
  const upd = () => (el.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
  upd();
  setInterval(upd, 10000);
}
function moveDoors(open, dur = 1500) {
  const leaves = room.door.leaves;
  const from = leaves.map((l) => l.position.x);
  return tween({
    dur,
    easing: ease.inOut,
    update: (k) => leaves.forEach((l, i) => (l.position.x = lerp(from[i], open ? l.userData.openX : l.userData.closedX, k))),
  });
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

async function enter() {
  if (body.dataset.view !== 'door' || busy) return;
  busy = true;
  initAudio();
  setVolume(settings.volume);
  setAmbient(settings.ambient);
  body.dataset.view = 'entering';
  sfx.door();
  const doors = moveDoors(true, 1500);
  await wait(500);
  let lit = false;
  await stage.flyPath(
    [VIEWS.door.pos.clone(), V(0, 1.62, 6.0), V(0, 1.66, 3.6), V(0, 1.86, 1.9), VIEWS.desk.pos.clone()],
    [VIEWS.door.look.clone(), V(0, 1.5, 2.5), V(0, 1.2, 0.2), V(0, 0.9, -0.05), VIEWS.desk.look.clone()],
    {
      dur: settings.reduced ? 1200 : 2600,
      onProgress: (k) => {
        if (!lit && k > 0.45) {
          lit = true;
          sfx.boot();
          rampLamp(1, 1800);
        }
      },
    }
  );
  stage.view = 'desk';
  body.dataset.view = 'desk';
  await doors;
  moveDoors(false, 1200);
  busy = false;
  if (!visited) {
    visited = true;
    scheduleLetters();
  }
}

async function lock() {
  if (busy || body.dataset.view === 'door') return;
  busy = true;
  closeDrawer();
  body.dataset.view = 'leaving';
  const doors = (async () => {
    await wait(700);
    sfx.door();
    await moveDoors(true, 1300);
  })();
  rampLamp(0, 2200);
  await stage.flyPath(
    [stage.camera.position.clone(), V(0, 1.75, 2.2), V(0, 1.64, 4.0), V(0, 1.62, 6.4), V(0.35, 1.62, 8.0), VIEWS.door.pos.clone()],
    [stage.look.clone(), V(0, 1.5, 4.6), V(0, 1.5, 8.5), V(3, 1.5, 9.5), V(1.2, 1.55, 5.6), VIEWS.door.look.clone()],
    { dur: settings.reduced ? 1200 : 3200 }
  );
  await doors;
  sfx.doorShut();
  moveDoors(false, 1300);
  stage.view = 'door';
  body.dataset.view = 'door';
  $('#enter span').textContent = 'Revenir';
  busy = false;
}

async function shutdown() {
  if (busy) return;
  busy = true;
  closeDrawer();
  sfx.power();
  await Promise.all([
    rampLamp(0, 1600),
    tween({ dur: 1600, update: (k) => setNeon(1 - k) }),
  ]);
  $('#veil').classList.add('on');
  await wait(900);
  $('#outro').hidden = false;
  body.dataset.view = 'off';
  stage.view = 'off';
  busy = false;
}
async function relight() {
  $('#outro').hidden = true;
  $('#veil').classList.remove('on');
  body.dataset.view = 'desk';
  sfx.boot();
  await Promise.all([stage.flyTo('desk'), rampLamp(1, 1600), tween({ dur: 1600, update: (k) => setNeon(k) })]);
}

// ——— Bulles, notifications ———
const tip = $('#tip');
function showTip(data, x, y) {
  hidePreview();
  tip.hidden = false;
  tip.querySelector('b').textContent = data.label;
  tip.querySelector('small').textContent = data.sub || '';
  const r = tip.getBoundingClientRect();
  tip.style.transform = `translate(${Math.min(x + 16, innerWidth - r.width - 8)}px, ${Math.max(8, y - r.height - 14)}px)`;
  tip.style.setProperty('--c', data.volume?.color || '#3fe6ff');
}
function hideTip() {
  tip.hidden = true;
}

// ——— Aperçu d'un livre (ce qu'il contient, avant de l'ouvrir) ———
let preview;
let previewYear = null;
function buildPreview() {
  preview = document.createElement('div');
  preview.id = 'book-preview';
  preview.hidden = true;
  document.body.appendChild(preview);
}
function previewHTML(volume) {
  return `
    <div class="bp-card">
      <div class="bp-rail"></div>
      <div class="bp-top">
        <span class="bp-num">${volume.numeral}</span>
        <div><p class="bp-kick">${esc(volume.period)}</p><h4>${esc(volume.title)}</h4></div>
      </div>
      <p class="bp-intro">${esc(volume.intro)}</p>
      <p class="bp-month-count">${volume.months.length} mois à feuilleter</p>
      <div class="bp-months">${volume.months.map((month) => `<span>${esc(month.name)}</span>`).join('')}</div>
      <p class="bp-hint">Cliquez pour ouvrir ce livre</p>
    </div>`;
}
function showBookPreview(volume, x, y) {
  if (!preview) buildPreview();
  if (previewYear !== volume) {
    previewYear = volume;
    preview.style.setProperty('--c', volume.color);
    preview.innerHTML = previewHTML(volume);
    preview.hidden = false;
    preview.classList.remove('in');
    void preview.offsetWidth; // relance l'animation
    preview.classList.add('in');
  }
  preview.hidden = false;
  const r = preview.getBoundingClientRect();
  const px = Math.min(x + 22, innerWidth - r.width - 12);
  const py = Math.min(Math.max(12, y - r.height / 2), innerHeight - r.height - 12);
  preview.style.transform = `translate(${px}px, ${py}px)`;
}
function hidePreview() {
  if (preview && !preview.hidden) {
    preview.hidden = true;
    previewYear = null;
  }
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function toast(title, sub, onClick) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'toast';
  el.innerHTML = `<span class="toast-ico">✉</span><span><b>${title}</b><small>${sub}</small></span>`;
  el.addEventListener('click', () => {
    el.remove();
    onClick?.();
  });
  $('#toasts').appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 500);
  }, 6000);
}

// ——— Événements ———
function wireUI() {
  const canvas = stage.renderer.domElement;
  document.querySelectorAll('.tool').forEach((t) => (t.querySelector('.tool-ico').innerHTML = TOOL_ICONS[t.dataset.tool]));
  let down = null;

  let moveRaf = 0;
  let lastMove = { x: 0, y: 0 };
  canvas.addEventListener('pointermove', (e) => {
    lastMove = { x: e.clientX, y: e.clientY };
    if (moveRaf) return; // au plus une sélection par frame
    moveRaf = requestAnimationFrame(() => {
      moveRaf = 0;
      const { x, y } = lastMove;
      if (busy || !['desk', 'shelf'].includes(body.dataset.view)) {
        if (hovered) hovered = null;
        canvas.style.cursor = '';
        hideTip();
        hidePreview();
        return;
      }
      const hit = stage.pick(x, y);
      const usable = hit && isUsable(hit.data);
      if (usable && hit.object !== hovered?.object) sfx.hover();
      hovered = usable ? hit : null;
      stage.invalidate();
      canvas.style.cursor = usable ? 'pointer' : '';
      if (usable && hit.data.type === 'book') showBookPreview(hit.data.volume, x, y);
      else if (usable) showTip(hit.data, x, y);
      else {
        hideTip();
        hidePreview();
      }
    });
  });
  canvas.addEventListener('pointerleave', () => {
    hovered = null;
    stage.invalidate();
    hideTip();
    hidePreview();
  });
  canvas.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    down = null;
    if (busy) return;
    const v = body.dataset.view;
    if (v === 'console' || v === 'post') return go('desk');
    if (drawerOpen) return closeDrawer();
    const hit = stage.pick(e.clientX, e.clientY);
    if (!hit || !isUsable(hit.data)) return;
    activate(hit);
  });

  function isUsable(d) {
    const v = body.dataset.view;
    if (v === 'shelf') return ['book', 'globe', 'clock'].includes(d.type);
    if (v === 'desk') return ['console', 'post', 'drawer', 'lamp'].includes(d.type);
    return false;
  }

  function activate(hit) {
    const d = hit.data;
    sfx.click();
    hideTip();
    hidePreview();
    switch (d.type) {
      case 'book':
        return openYear(d.volume);
      case 'globe':
        return openOnDesk(planSheet(YEARS, { onOpenYear: openYear }));
      case 'clock':
        return toast('Horloge', new Date().toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' }));
      case 'console':
        return go('console');
      case 'post':
        return go('post');
      case 'drawer':
        return toggleDrawer();
      case 'lamp':
        lampOn = !lampOn;
        sfx.lever();
        setLamp(lampLevel);
        return stage.bumpShadow();
    }
  }

  $('#enter').addEventListener('click', enter);
  $('#relight').addEventListener('click', relight);
  document.querySelectorAll('[data-go]').forEach((b) =>
    b.addEventListener('click', () => {
      sfx.click();
      const g = b.dataset.go;
      if (g === 'drawer') return toggleDrawer();
      go(g);
    })
  );
  $('#drawer .drawer-front').addEventListener('click', closeDrawer);
  $('#drawer').addEventListener('click', (e) => {
    const t = e.target.closest('.tool');
    if (t) {
      sfx.click();
      useTool(t.dataset.tool, t);
    }
  });
  $('#drawer').addEventListener('pointerover', (e) => {
    const t = e.target.closest('.tool');
    if (t && !t.contains(e.relatedTarget)) sfx.hover();
  });
  $('.pb-letters').addEventListener('click', (e) => {
    const b = e.target.closest('.envelope');
    if (b) readLetter(letters.find((l) => l.id === Number(b.dataset.id)), b);
  });

  addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
    const v = body.dataset.view;
    if (v === 'door') {
      if (e.key === 'Enter') enter();
      return;
    }
    if (e.key === 'Escape') {
      if (typing) return e.target.blur();
      if (drawerOpen) return closeDrawer();
      if (v !== 'desk' && !busy && ['shelf', 'console', 'post'].includes(v)) return go('desk');
      return;
    }
    if (typing || busy || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!['desk', 'shelf', 'console', 'post'].includes(v)) return;
    const k = e.key.toLowerCase();
    if (k === 'a') go(v === 'shelf' ? 'desk' : 'shelf');
    else if (k === 'c') go(v === 'console' ? 'desk' : 'console');
    else if (k === 'n') go(v === 'post' ? 'desk' : 'post');
    else if (k === 'd') toggleDrawer();
    else if (k === 'f') openTimeline();
    else if (k === 'l') lock();
    else if (k === 'm') {
      const w = wm.focused();
      if (w) wm.fold(w);
      else wm.cycle();
    } else if (e.key === 'Tab' && v === 'desk') {
      e.preventDefault();
      wm.cycle();
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && v === 'desk') {
      // Les flèches tournent les pages de la salle au premier plan
      // (si le focus est déjà dans la feuille, elle les a reçues elle-même).
      const w = wm.focused();
      if (w?.turn && !w.el.contains(e.target)) w.el.dispatchEvent(new KeyboardEvent('keydown', { key: e.key }));
    } else return;
    e.preventDefault();
  });
}

boot().catch((err) => {
  console.error(err);
  loader.set(0, 'Le bureau n\'a pas pu s\'allumer : ' + (err?.message || err));
  $('#loader').classList.add('error');
});
