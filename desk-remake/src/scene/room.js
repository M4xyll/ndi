// La pièce : bureau, rayonnage des vingt années, pupitre, boîte aux lettres,
// lampe, et la porte d'entrée du musée.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getMotionScale } from '../tween.js';
import * as T from './textures.js';
import { SHELF_COLUMNS, YEAR_RANGE } from '../data/years.js';

export const DESK = { w: 2.6, d: 1.1, y: 0.76 };
export const SHELF = { x0: -1.55, x1: 1.55, z: -1.6, depth: 0.34, boards: [1.06, 1.63, 2.2, 2.77] };
export const DOOR = { z: 4.6, w: 1.4, h: 2.35 };

function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

function tag(obj, data) {
  obj.userData.interactive = data;
  return obj;
}

export async function buildRoom(scene, { collections, onStep }) {
  const updaters = [];
  const glowMaterials = new Map();
  const glowMat = (color, intensity = 2.5) => {
    const key = `${color}:${intensity}`;
    if (!glowMaterials.has(key)) {
      glowMaterials.set(key, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(color), emissiveIntensity: intensity * 0.45, roughness: 1 }));
    }
    return glowMaterials.get(key);
  };
  const step = async (frac, label) => { if (onStep) await onStep(frac, label); };
  const metal = new THREE.MeshStandardMaterial({ color: 0x303732, roughness: 0.35, metalness: 0.8 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x171d1a, roughness: 0.45, metalness: 0.7 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xbeb9a8, roughness: 0.18, metalness: 1 });

  // ——— Coque de la pièce ———
  const floorTex = T.floorTiles();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, DOOR.z - SHELF.z + 0.2),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.32, metalness: 0.4 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (DOOR.z + SHELF.z) / 2);
  floor.receiveShadow = true;
  floorTex.repeat.set(3, 3);
  scene.add(floor);

  const wallTex = T.wallPanels();
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.75, metalness: 0.25 });
  const W = 3.2;
  const H = 3.1;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, H), wallMat);
  back.position.set(0, H / 2, SHELF.z);
  back.receiveShadow = true;
  scene.add(back);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.z - SHELF.z, H), wallMat);
    side.rotation.y = -s * Math.PI / 2;
    side.position.set(s * W, H / 2, (DOOR.z + SHELF.z) / 2);
    side.receiveShadow = true;
    scene.add(side);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, DOOR.z - SHELF.z), new THREE.MeshStandardMaterial({ color: 0x06080d, roughness: 0.9 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, H, (DOOR.z + SHELF.z) / 2);
  scene.add(ceil);

  // Gorges lumineuses au plafond : la source principale de lumière de la salle.
  const cyan = glowMat(0xa8c6b7, 3);
  const magenta = glowMat(0xc4a58a, 2.2);
  box(W * 2, 0.012, 0.012, cyan, 0, H - 0.08, SHELF.z + 0.02, scene).castShadow = false;
  for (const s of [-1, 1]) {
    box(0.012, 0.012, DOOR.z - SHELF.z, cyan, s * (W - 0.02), H - 0.08, (DOOR.z + SHELF.z) / 2, scene).castShadow = false;
  }
  // Une lumière de plafond qui éclaire vraiment la salle (pas qu'un néon décoratif).
  const roomLight = new THREE.PointLight(0xc3d2e6, 2.6, 8, 2);
  roomLight.position.set(0, H - 0.2, SHELF.z + 1.6);
  scene.add(roomLight);

  await step(0.12, 'Montage du rayonnage…');
  // ——— Rayonnage ———
  const shelfGroup = new THREE.Group();
  scene.add(shelfGroup);
  const sw = SHELF.x1 - SHELF.x0;
  const sz = SHELF.z + SHELF.depth / 2;
  for (const y of SHELF.boards) {
    box(sw, 0.03, SHELF.depth, metal, 0, y, sz, shelfGroup);
    const led = box(sw - 0.06, 0.006, 0.01, glowMat(0xd9f4ff, 1.6), 0, y - 0.018, SHELF.z + SHELF.depth - 0.02, shelfGroup);
    led.castShadow = false;
  }
  for (const x of [SHELF.x0, SHELF.x1]) box(0.03, SHELF.boards[3] - SHELF.boards[0] + 0.03, SHELF.depth, metal, x, (SHELF.boards[0] + SHELF.boards[3]) / 2, sz, shelfGroup);
  const shelfLight = new THREE.PointLight(0xe9e3cf, 3.2, 2.8, 2);
  shelfLight.position.set(0, 2.15, SHELF.z + 0.55);
  scene.add(shelfLight);

  // ——— Deux rangées de dix années, de gauche à droite ———
  const pagesTex = T.pagesTexture();
  const books = [];
  const makeBook = (volume, { t, h, d }) => {
    const g = new THREE.Group();
    const spine = T.bookSpine(volume);
    const coverMat = new THREE.MeshStandardMaterial({ map: T.bookCover(volume.color), roughness: 0.5, metalness: 0.5 });
    const pagesMat = new THREE.MeshStandardMaterial({ map: pagesTex, roughness: 0.9 });
    const ct = Math.max(0.006, t * 0.07);
    box(t - ct * 2, h * 0.96, d * 0.95, pagesMat, 0, 0, -d * 0.02, g);
    box(ct, h, d, coverMat, -t / 2 + ct / 2, 0, 0, g);
    const pivot = new THREE.Group();
    pivot.position.set(t / 2, 0, d / 2);
    g.add(pivot);
    box(ct, h, d, coverMat, -ct / 2, 0, -d / 2, pivot);
    const spineMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(t, h),
      new THREE.MeshStandardMaterial({ map: spine, emissiveMap: spine, emissive: 0xffffff, emissiveIntensity: 0.16, roughness: 0.8, metalness: 0.05 })
    );
    spineMesh.position.z = d / 2 + 0.0015;
    g.add(spineMesh);
    g.userData.cover = pivot;
    g.userData.size = { t, h, d };
    return g;
  };

  const columns = SHELF_COLUMNS;
  const pitch = 0.18;
  collections.forEach((volume, i) => {
    const row = Math.floor(i / columns);
    const column = i % columns;
    const baseY = SHELF.boards[2 - row] + 0.015;
    const x = (column - (columns - 1) / 2) * pitch;
    const h = 0.4 + (i % 3) * 0.008;
    const t = 0.15 - (i % 2) * 0.006;
    const b = makeBook(volume, { t, h, d: 0.26 });
    b.position.set(x, baseY + h / 2, SHELF.z + 0.15);
    b.userData.home = { pos: b.position.clone(), quat: b.quaternion.clone() };
    b.userData.shelf = { row, column };
    tag(b, { type: 'book', volume, label: `${volume.name} · ${volume.title}`, sub: volume.period });
    scene.add(b);
    books.push(b);
  });
  for (const board of [2, 1]) {
    for (const side of [-1, 1]) {
      box(0.025, 0.26, 0.22, chrome, side * 0.94, SHELF.boards[board] + 0.145, SHELF.z + 0.16, scene);
    }
  }
  // Horloge sur l'étagère du bas.
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-1.0, SHELF.boards[0] + 0.015, SHELF.z + 0.18);
  scene.add(clockGroup);
  const clockBody = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.2, 0.16, 2, 0.03), darkMetal);
  clockBody.position.y = 0.1;
  clockBody.castShadow = true;
  clockGroup.add(clockBody);
  const clockScreen = T.makeDynamic(512, 224, (g, w, h) => {
    const now = new Date();
    g.fillStyle = '#04070b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,70,60,0.08)';
    g.font = '700 120px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('88:88', w / 2 - 30, h / 2 - 10);
    g.shadowColor = '#ff4b3e';
    g.shadowBlur = 20;
    g.fillStyle = '#ff5b4a';
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    g.fillText(`${hh}${now.getSeconds() % 2 ? ':' : ' '}${mm}`, w / 2 - 30, h / 2 - 10);
    g.font = '700 44px "JetBrains Mono", monospace';
    g.fillText(String(now.getSeconds()).padStart(2, '0'), w - 56, h / 2 + 18);
    g.shadowBlur = 0;
    g.font = '500 24px "JetBrains Mono", monospace';
    g.fillStyle = 'rgba(255,120,100,0.75)';
    g.fillText(now.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase(), w / 2 - 30, h - 28);
  });
  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.158),
    new THREE.MeshStandardMaterial({ map: clockScreen.texture, emissiveMap: clockScreen.texture, emissive: 0xffffff, emissiveIntensity: 1.2 })
  );
  clockFace.position.set(0, 0.1, 0.081);
  clockGroup.add(clockFace);
  tag(clockGroup, { type: 'clock', label: 'Horloge', sub: new Date().toLocaleDateString('fr-FR') });
  let lastSec = -1;
  updaters.push((t, dt, view) => {
    if (view !== 'shelf') return;
    const s = new Date().getSeconds();
    if (s !== lastSec) {
      lastSec = s;
      clockScreen.update();
    }
  });

  // Globe holographique.
  const globe = new THREE.Group();
  globe.position.set(1.0, SHELF.boards[0] + 0.015, SHELF.z + 0.18);
  scene.add(globe);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 48), chrome);
  pedestal.position.y = 0.02;
  globe.add(pedestal);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.004, 8, 64), glowMat(0xa8c6b7, 4));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.042;
  globe.add(ring);
  const sphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.13, 2),
    new THREE.MeshBasicMaterial({ color: 0xa8c6b7, wireframe: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sphere.position.y = 0.24;
  globe.add(sphere);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), glowMat(0xc6d4c6, 2));
  core.position.y = 0.24;
  globe.add(core);
  tag(globe, { type: 'globe', label: 'Plan du rayonnage', sub: `vingt livres · ${YEAR_RANGE}` });
  updaters.push((t, dt, view) => {
    if (view !== 'shelf' || getMotionScale() < 0.5) return;
    sphere.rotation.y = t * 0.4;
    sphere.rotation.x = Math.sin(t * 0.3) * 0.2;
    core.scale.setScalar(1 + Math.sin(t * 2) * 0.08);
  });

  await step(0.42, 'Pose du bureau…');
  // ——— Bureau ———
  const deskGroup = new THREE.Group();
  scene.add(deskGroup);
  const topMat = new THREE.MeshStandardMaterial({ map: T.deskTop(), roughness: 0.58, metalness: 0.3 });
  // Six matériaux, un par face : seule la face du dessus (+y) porte la texture.
  const top = new THREE.Mesh(new THREE.BoxGeometry(DESK.w, 0.05, DESK.d), [metal, metal, topMat, metal, metal, metal]);
  top.position.set(0, DESK.y - 0.025, 0);
  top.receiveShadow = true;
  top.castShadow = true;
  deskGroup.add(top);
  box(DESK.w - 0.02, 0.006, 0.006, cyan, 0, DESK.y - 0.03, DESK.d / 2 + 0.002, deskGroup).castShadow = false;
  // Caisson et piètement.
  box(DESK.w - 0.12, 0.12, DESK.d - 0.1, darkMetal, 0, DESK.y - 0.11, -0.02, deskGroup);
  for (const s of [-1, 1]) {
    box(0.08, DESK.y - 0.17, DESK.d - 0.25, darkMetal, s * (DESK.w / 2 - 0.2), (DESK.y - 0.17) / 2, -0.05, deskGroup);
    box(0.004, DESK.y - 0.25, 0.004, cyan, s * (DESK.w / 2 - 0.2), (DESK.y - 0.17) / 2, DESK.d / 2 - 0.17, deskGroup).castShadow = false;
  }
  // Tiroir.
  const drawer = new THREE.Group();
  deskGroup.add(drawer);
  box(0.9, 0.1, 0.02, metal, 0, DESK.y - 0.11, DESK.d / 2 - 0.05, drawer);
  const handle = box(0.32, 0.018, 0.03, chrome, 0, DESK.y - 0.11, DESK.d / 2 - 0.02, drawer);
  const handleGlow = box(0.3, 0.004, 0.004, glowMat(0xa8c6b7, 3), 0, DESK.y - 0.121, DESK.d / 2 - 0.004, drawer);
  handleGlow.castShadow = false;
  const handleHit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.1), new THREE.MeshBasicMaterial({ visible: false }));
  handleHit.position.set(0, DESK.y - 0.08, DESK.d / 2);
  drawer.add(handleHit);
  tag(drawer, { type: 'drawer', label: 'Tiroir', sub: 'frise, plan, carnet, réglages · D' });

  // ——— Lampe ———
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 40), chrome);
  lampBase.position.set(-0.42, DESK.y + 0.01, -0.44);
  lampBase.castShadow = true;
  scene.add(lampBase);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.42, DESK.y + 0.02, -0.44),
    new THREE.Vector3(-0.44, DESK.y + 0.45, -0.46),
    new THREE.Vector3(-0.36, DESK.y + 0.78, -0.36),
    new THREE.Vector3(-0.18, DESK.y + 0.86, -0.18),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.008, 8), chrome);
  arm.castShadow = true;
  scene.add(arm);
  const headPos = new THREE.Vector3(-0.18, DESK.y + 0.84, -0.18);
  const lampRingMat = glowMat(0xffd9a8, 4);
  const lampRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.009, 12, 64), lampRingMat);
  lampRing.position.copy(headPos);
  lampRing.rotation.x = Math.PI / 2;
  scene.add(lampRing);
  const lampDisc = new THREE.Mesh(new THREE.CircleGeometry(0.078, 48), glowMat(0xfff1dc, 1.2));
  lampDisc.position.copy(headPos).add(new THREE.Vector3(0, 0.002, 0));
  lampDisc.rotation.x = Math.PI / 2;
  scene.add(lampDisc);
  const spot = new THREE.SpotLight(0xffe3c2, 7, 0, 1.0, 0.85, 1.6);
  spot.position.copy(headPos).add(new THREE.Vector3(0, -0.01, 0));
  spot.target.position.set(0.15, DESK.y, 0.08);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.02;
  spot.shadow.radius = 4;
  scene.add(spot, spot.target);
  const lampHit = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
  lampRing.add(lampHit);
  for (const part of [lampRing, lampBase, arm]) tag(part, { type: 'lamp', label: 'Lampe', sub: 'cliquer pour l\'allumer / l\'éteindre' });

  await step(0.6, 'Branchement du pupitre…');
  // ——— Pupitre (Control Panel) ———
  const consoleG = new THREE.Group();
  consoleG.position.set(-0.95, DESK.y, -0.36);
  scene.add(consoleG);
  box(0.6, 0.06, 0.32, darkMetal, 0, 0.03, 0, consoleG);
  const slope = new THREE.Group();
  slope.position.set(0, 0.06, 0.15);
  slope.rotation.x = 1.05;
  consoleG.add(slope);
  box(0.6, 0.02, 0.3, metal, 0, 0, -0.15, slope);
  const consoleScreen = T.makeDynamic(512, 256, (g, w, h, t) => {
    g.fillStyle = '#03080c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(63,230,255,0.15)';
    g.lineWidth = 1;
    for (let x = 0; x < w; x += 32) g.strokeRect(x, 0, 32, h);
    for (let y = 0; y < h; y += 32) g.strokeRect(0, y, w, 32);
    const waves = [['#3fe6ff', 1, 40], ['#ff3fd2', 1.7, 26], ['#ffd84d', 0.6, 18]];
    waves.forEach(([c, f, a], k) => {
      g.strokeStyle = c;
      g.lineWidth = 2.5;
      g.shadowColor = c;
      g.shadowBlur = 8;
      g.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = h / 2 + Math.sin(x * 0.02 * f + t * (1.2 + k)) * a * Math.sin(t * 0.3 + k);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    });
    g.shadowBlur = 0;
    g.fillStyle = '#3fe6ff';
    g.font = '600 20px "JetBrains Mono", monospace';
    g.fillText('PUPITRE · SALLE DE CONSULTATION', 16, 28);
    g.fillText(`${(48 + Math.sin(t) * 3).toFixed(1)} kW`, w - 110, h - 16);
  });
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.17),
    new THREE.MeshStandardMaterial({ map: consoleScreen.texture, emissiveMap: consoleScreen.texture, emissive: 0xffffff, emissiveIntensity: 1.1 })
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.set(-0.08, 0.0105, -0.15);
  slope.add(screen);
  const knobMat = new THREE.MeshStandardMaterial({ color: 0x2a3344, roughness: 0.3, metalness: 0.9 });
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.03, 32), knobMat);
  knob.position.set(0.19, 0.025, -0.1);
  slope.add(knob);
  const knobDot = box(0.004, 0.004, 0.022, glowMat(0xa8c6b7, 3), 0, 0.016, -0.012, knob);
  knobDot.castShadow = false;
  for (let i = 0; i < 3; i++) {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), glowMat([0x5dff9e, 0xffd84d, 0xff4b3e][i], 3));
    led.position.set(0.14 + i * 0.05, 0.012, -0.24);
    slope.add(led);
  }
  const lockBtn = box(0.05, 0.016, 0.03, glowMat(0x3d8bff, 2.5), 0.19, 0.01, -0.2, slope);
  lockBtn.castShadow = false;
  const consoleHit = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.32, 0.36), new THREE.MeshBasicMaterial({ visible: false }));
  consoleHit.position.y = 0.14;
  consoleG.add(consoleHit);
  tag(consoleG, { type: 'console', label: 'Pupitre', sub: 'lumière, son, sortie · C' });
  let lastConsoleFrame = -Infinity;
  updaters.push((t, dt, view) => {
    // L'écran du pupitre ne se redessine que lorsqu'on le regarde.
    if (view !== 'console') return;
    if (t - lastConsoleFrame >= 0.1) {
      lastConsoleFrame = t;
      consoleScreen.update(t);
    }
  });

  // ——— Boîte aux lettres pneumatique ———
  const postG = new THREE.Group();
  postG.position.set(0.98, DESK.y, -0.34);
  scene.add(postG);
  const postBody = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.3, 0.3, 2, 0.04), metal);
  postBody.position.y = 0.15;
  postBody.castShadow = true;
  postG.add(postBody);
  box(0.28, 0.012, 0.04, new THREE.MeshStandardMaterial({ color: 0x000000 }), 0, 0.302, 0.02, postG);
  const postLedMat = glowMat(0xffb347, 1.5);
  const slotGlow = box(0.3, 0.004, 0.05, postLedMat, 0, 0.297, 0.02, postG);
  slotGlow.castShadow = false;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), new THREE.MeshStandardMaterial({ map: T.postLabel(), emissive: 0xffb347, emissiveIntensity: 0.25, roughness: 0.4 }));
  label.position.set(0, 0.16, 0.151);
  postG.add(label);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide }));
  tube.position.set(0.12, 0.55, -0.08);
  postG.add(tube);
  const tubeRing = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.005, 8, 32), glowMat(0xffb347, 2));
  tubeRing.rotation.x = Math.PI / 2;
  tubeRing.position.set(0.12, 0.31, -0.08);
  postG.add(tubeRing);
  const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.06, 8, 16), glowMat(0xffb347, 2));
  capsule.position.set(0.12, 2, -0.08);
  capsule.visible = false;
  postG.add(capsule);
  const postHit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.36), new THREE.MeshBasicMaterial({ visible: false }));
  postHit.position.y = 0.18;
  postG.add(postHit);
  tag(postG, { type: 'post', label: 'Boîte aux lettres', sub: 'messages du musée · N' });

  await step(0.78, 'Montage de la porte…');
  // ——— Porte d'entrée ———
  const doorG = new THREE.Group();
  scene.add(doorG);
  const wallOut = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.6, metalness: 0.35 });
  const half = DOOR.w / 2;
  const wt = 0.24;
  box(W - half, H, wt, wallOut, -(half + (W - half) / 2), H / 2, DOOR.z, doorG);
  box(W - half, H, wt, wallOut, half + (W - half) / 2, H / 2, DOOR.z, doorG);
  box(DOOR.w, H - DOOR.h, wt, wallOut, 0, DOOR.h + (H - DOOR.h) / 2, DOOR.z, doorG);
  // Façade extérieure plus large que la pièce.
  // Façade extérieure, plus large que la pièce, percée à l'emplacement de la porte.
  const facade = new THREE.Mesh(
    (() => {
    const shape = new THREE.Shape();
    shape.moveTo(-8, 0);
    shape.lineTo(8, 0);
    shape.lineTo(8, 7);
    shape.lineTo(-8, 7);
    shape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-half - 0.06, 0);
    hole.lineTo(-half - 0.06, DOOR.h + 0.06);
    hole.lineTo(half + 0.06, DOOR.h + 0.06);
    hole.lineTo(half + 0.06, 0);
    hole.closePath();
    shape.holes.push(hole);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false });
    })(),
    wallOut
  );
  facade.position.set(0, 0, DOOR.z + 0.12);
  facade.receiveShadow = true;
  doorG.add(facade);
  const frameMat = glowMat(0xa8c6b7, 2);
  for (const s of [-1, 1]) box(0.02, DOOR.h + 0.04, 0.02, frameMat, s * (half + 0.03), DOOR.h / 2, DOOR.z + 0.24, doorG).castShadow = false;
  box(DOOR.w + 0.08, 0.02, 0.02, frameMat, 0, DOOR.h + 0.03, DOOR.z + 0.24, doorG).castShadow = false;
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x343a33, roughness: 0.28, metalness: 0.9 });
  const leaves = [-1, 1].map((s) => {
    const leaf = new THREE.Group();
    leaf.userData.dynamic = true;
    leaf.position.set(s * half / 2, DOOR.h / 2, DOOR.z + 0.13);
    box(half, DOOR.h, 0.05, doorMat, 0, 0, 0, leaf);
    box(0.006, DOOR.h * 0.9, 0.006, glowMat(0xa8c6b7, 2.5), -s * (half / 2 - 0.01), 0, 0.028, leaf).castShadow = false;
    box(half * 0.6, 0.006, 0.006, glowMat(0xc4a58a, 2), 0, 0.2, 0.028, leaf).castShadow = false;
    leaf.userData.closedX = s * half / 2;
    leaf.userData.openX = s * (half / 2 + half - 0.04);
    doorG.add(leaf);
    return leaf;
  });
  // Enseigne et borne.
  const signScreen = T.makeDynamic(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(2,6,10,0.9)';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9e3d5';
    g.font = '54px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('MUSÉE DES FUTURS PROCHES', w / 2, 120);
    g.fillStyle = '#b7bda7';
    g.font = '400 34px "JetBrains Mono", monospace';
    g.fillText(YEAR_RANGE, w / 2, 196);
    g.shadowBlur = 0;
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.6),
    new THREE.MeshStandardMaterial({ map: signScreen.texture, emissiveMap: signScreen.texture, emissive: 0xffffff, emissiveIntensity: 0.75, transparent: true })
  );
  sign.position.set(0, DOOR.h + 0.5, DOOR.z + 0.24);
  doorG.add(sign);
  // Bornes lumineuses sur l'allée.
  for (let i = 0; i < 6; i++) {
    for (const s of [-1, 1]) {
      const z = DOOR.z + 1.4 + i * 1.6;
      box(0.06, 0.5, 0.06, darkMetal, s * 1.3, 0.25, z, scene);
      box(0.064, 0.08, 0.064, glowMat(i % 2 ? 0xc4a58a : 0xa8c6b7, 3), s * 1.3, 0.46, z, scene).castShadow = false;
    }
  }
  const groundTex = T.floorTiles();
  groundTex.repeat.set(30, 30);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: groundTex, color: 0x5a6a80, roughness: 0.8, metalness: 0.2 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.002, DOOR.z + 40.2);
  ground.receiveShadow = true;
  scene.add(ground);
  for (const s of [-1, 1]) box(0.03, 0.004, 12, glowMat(0xa8c6b7, 1.4), s * 0.9, 0.003, DOOR.z + 6.3, scene).castShadow = false;
  const outsideLight = new THREE.PointLight(0xd8c8a9, 2.5, 5, 2);
  outsideLight.position.set(0, 2.9, DOOR.z + 1.2);
  scene.add(outsideLight);

  // Ciel étoilé, visible depuis l'extérieur.
  const starGeo = new THREE.BufferGeometry();
  const pts = [];
  for (let i = 0; i < 2200; i++) {
    const th = Math.random() * Math.PI * 2;
    const y = Math.random() * 0.95 + 0.04; // au-dessus de l'horizon
    const r = 70;
    const ring = Math.sqrt(1 - y * y);
    pts.push(Math.cos(th) * ring * r, y * r, Math.sin(th) * ring * r + 6);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.75, fog: false }));
  scene.add(stars);

  await step(0.92, 'Poussière et étoiles…');
  // Particules de poussière dans le faisceau de la lampe.
  const dustGeo = new THREE.BufferGeometry();
  const dust = [];
  for (let i = 0; i < 70; i++) dust.push(-0.1 + (Math.random() - 0.5) * 0.5, DESK.y + 0.15 + Math.random() * 0.6, -0.1 + (Math.random() - 0.5) * 0.5);
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
  const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffe6c4, size: 0.003, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dustPts);

  // Les éléments fixes qui partagent un matériau partent en un seul appel GPU.
  // Les livres, la porte et tous les objets interactifs gardent leur géométrie.
  mergeStaticMeshes(scene);

  return {
    books,
    allBooks: books,
    drawer,
    handle,
    consoleG,
    postG,
    globe,
    clockGroup,
    lamp: { spot, ring: lampRingMat, disc: lampDisc.material, base: 7 },
    lampParts: [lampRing, lampBase, arm],
    door: { leaves },
    capsule,
    accents: [cyan, magenta, frameMat],
    setPostPulse(on) {
      postLedMat.emissiveIntensity = on ? 1.4 : 0.35;
    },
    knob,
    update(t, dt, view) {
      for (const u of updaters) u(t, dt, view);
    },
  };
}

function mergeStaticMeshes(scene) {
  scene.updateMatrixWorld(true);
  const batches = new Map();
  scene.traverse((mesh) => {
    if (!mesh.isMesh || Array.isArray(mesh.material) || !mesh.material.visible) return;
    for (let parent = mesh; parent; parent = parent.parent) {
      if (parent.userData.interactive || parent.userData.dynamic) return;
    }
    const key = `${mesh.material.uuid}:${mesh.castShadow}:${mesh.receiveShadow}`;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(mesh);
  });
  for (const meshes of batches.values()) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map((mesh) => mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    const geometry = mergeGeometries(geometries);
    for (const part of geometries) part.dispose();
    if (!geometry) continue;
    const first = meshes[0];
    const batch = new THREE.Mesh(geometry, first.material);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    batch.matrixAutoUpdate = false;
    scene.add(batch);
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
  }
}
