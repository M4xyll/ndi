// Rendu, caméra, points de vue, sélection à la souris et qualité adaptative.
import * as THREE from 'three';
import { tween, ease, getMotionScale, onAnimationFrame } from '../tween.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);

export const VIEWS = {
  door: { pos: v(0, 1.75, 9.6), look: v(-1.15, 1.85, 4.6) },
  desk: { pos: v(0, 2.2, 1.2), look: v(0, 0.74, -0.12) },
  shelf: { pos: v(0, 1.82, 1.05), look: v(0, 2.08, -1.6) },
  console: { pos: v(-0.93, 1.2, 0.3), look: v(-0.95, 0.83, -0.34) },
  post: { pos: v(0.96, 1.2, 0.3), look: v(0.98, 0.9, -0.34) },
};

// Niveaux réels de rendu. `ratio` est plafonné par le devicePixelRatio.
export const QUALITY = {
  auto: { label: 'Auto', auto: true },
  ultra: { label: 'Ultra', ratio: 1.75, shadows: true, shadowSize: 2048, bloom: 0.28 },
  haute: { label: 'Haute', ratio: 1.25, shadows: true, shadowSize: 1024, bloom: 0.18 },
  basse: { label: 'Basse', ratio: 0.85, shadows: false, shadowSize: 512, bloom: 0 },
  plate: { label: 'Éco', ratio: 0.7, shadows: false, shadowSize: 512, bloom: 0 },
};
const LADDER = ['ultra', 'haute', 'basse', 'plate']; // du plus beau au plus léger

// Point de départ de l'auto, deviné d'après la machine.
function guessLevel() {
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (coarse || mem <= 3 || cores <= 2) return 'basse';
  return 'haute';
}

export function createStage(container) {
  // `high-performance` demande au navigateur la carte graphique dédiée s'il y en a une.
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: false, depth: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Les ombres ne sont recalculées que lorsqu'on le demande (scène surtout immobile).
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111513);
  scene.fog = new THREE.FogExp2(0x111513, 0.04);
  // Environnement bon marché : un dégradé ciel→sol convolué par PMREM depuis
  // une petite équirectangulaire, au lieu de RoomEnvironment (bien plus lent).
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const environment = gradientEnv();
  scene.environment = pmrem.fromEquirectangular(environment).texture;
  environment.dispose();
  pmrem.dispose();
  scene.environmentIntensity = 0.3;
  // Un peu de lumière ambiante chaude, pour une salle habitée plutôt qu'un vide bleu.
  const hemi = new THREE.HemisphereLight(0xcdd9ee, 0x191520, 0.62);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight(0xdbe6ff, 0.22);
  fill.position.set(-2, 4, 3);
  scene.add(fill);

  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.02, 120);
  const look = VIEWS.door.look.clone();
  camera.position.copy(VIEWS.door.pos);
  camera.lookAt(look);

  // Les passes et leurs buffers GPU ne sont chargés qu'à l'activation de la lueur.
  let composer = null;
  let bloomPass = null;
  let composerLoading = null;
  let bloomEnabled = false;
  let bloomStrength = 0;
  const bloom = {
    get enabled() { return bloomEnabled; },
    set enabled(value) {
      bloomEnabled = value;
      if (value) ensureComposer();
      invalidate();
    },
    get strength() { return bloomStrength; },
    set strength(value) {
      bloomStrength = value;
      if (bloomPass) bloomPass.strength = value;
      invalidate();
    },
  };
  async function ensureComposer() {
    if (composer || composerLoading) return;
    composerLoading = Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/OutputPass.js'),
    ]);
    try {
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await composerLoading;
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), bloomStrength, 0.5, 0.9);
      const setSize = bloomPass.setSize.bind(bloomPass);
      bloomPass.setSize = (w, h) => setSize(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(innerWidth, innerHeight);
      invalidate();
    } catch (error) {
      bloomEnabled = false;
      composerLoading = null;
      console.error('Chargement de la lueur impossible', error);
    }
  }

  let spot = null;
  let onLevel = null; // notifié quand le niveau effectif change (pour l'UI)
  let requested = 'auto'; // ce que l'utilisateur a demandé
  let level = guessLevel(); // niveau effectif courant
  let autoMode = true;

  function applyLevel(key, { silent } = {}) {
    const q = QUALITY[key] || QUALITY.haute;
    level = key;
    renderer.shadowMap.enabled = q.shadows;
    if (spot) spot.castShadow = q.shadows;
    if (spot && q.shadows && spot.shadow.mapSize.width !== q.shadowSize) {
      spot.shadow.mapSize.set(q.shadowSize, q.shadowSize);
      spot.shadow.map?.dispose();
      spot.shadow.map = null;
    }
    bloom.strength = q.bloom;
    renderer.shadowMap.needsUpdate = true;
    resize();
    if (!silent) onLevel?.(key, requested);
  }

  // `setQuality('auto')` relance l'adaptation ; un niveau explicite la fige.
  function setQuality(key) {
    if (!QUALITY[key]) key = 'auto';
    requested = key;
    autoMode = QUALITY[key]?.auto;
    adapt.reset();
    applyLevel(autoMode ? guessLevel() : key);
  }

  // Mesure du coût des images, sans compter les pauses volontaires au repos.
  const adapt = {
    cost: 0,
    frames: 0,
    reset() {
      this.cost = 0;
      this.frames = 0;
    },
    sample(cost) {
      if (!autoMode) return;
      this.frames++;
      this.cost += cost;
      if (this.frames < 12 || (this.cost < 1200 && this.frames < 45)) return;
      const average = this.cost / this.frames;
      this.reset();
      const i = LADDER.indexOf(level);
      if (average > 24 && i < LADDER.length - 1) {
        applyLevel(LADDER[Math.min(LADDER.length - 1, i + (average > 45 ? 2 : 1))]);
      }
    },
  };

  function bumpShadow() {
    renderer.shadowMap.needsUpdate = true;
    invalidate();
  }

  function fitFov() {
    const a = innerWidth / innerHeight;
    camera.fov = a < 1.35 ? Math.min(78, 45 * Math.pow(1.35 / a, 0.75)) : 45;
    camera.aspect = a;
    camera.updateProjectionMatrix();
  }
  function resize() {
    const pixelBudget = autoMode ? Math.sqrt(2_000_000 / (innerWidth * innerHeight)) : Infinity;
    const ratio = Math.min(devicePixelRatio, QUALITY[level].ratio, pixelBudget);
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    composer?.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    composer?.setSize(innerWidth, innerHeight);
    fitFov();
    bumpShadow();
  }
  let resizeT;
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(resize, 120);
    fitFov();
  });
  fitFov();

  // ——— Déplacements de caméra ———
  let view = 'door';
  let camAnim = 0;
  let moving = 0; // >0 tant qu'une caméra bouge
  function flyTo(name, { dur = 1100, easing = ease.inOut } = {}) {
    const target = VIEWS[name];
    const p0 = camera.position.clone();
    const l0 = look.clone();
    const id = ++camAnim;
    view = name;
    moving++;
    invalidate();
    return tween({
      dur,
      easing,
      update: (k) => {
        if (id !== camAnim) return;
        camera.position.lerpVectors(p0, target.pos, k);
        look.lerpVectors(l0, target.look, k);
        camera.lookAt(look);
      },
    }).then(() => moving--);
  }
  function flyPath(points, looks, { dur = 3000, easing = ease.inOutSine, onProgress } = {}) {
    const curve = new THREE.CatmullRomCurve3(points);
    const lookCurve = new THREE.CatmullRomCurve3(looks);
    const id = ++camAnim;
    moving++;
    invalidate();
    return tween({
      dur,
      easing,
      update: (k) => {
        if (id !== camAnim) return;
        camera.position.copy(curve.getPoint(k));
        look.copy(lookCurve.getPoint(k));
        camera.lookAt(look);
        onProgress?.(k);
      },
    }).then(() => moving--);
  }

  const parallax = { x: 0, y: 0, tx: 0, ty: 0, enabled: true };
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!parallax.enabled || getMotionScale() < 0.5) return;
    parallax.tx = (e.clientX / innerWidth - 0.5) * 2;
    parallax.ty = (e.clientY / innerHeight - 0.5) * 2;
    invalidate();
  }, { passive: true });

  // ——— Sélection ———
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let pickables = [];
  const setPickables = (list) => (pickables = list);
  function pick(clientX, clientY) {
    ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickables, true);
    for (const h of hits) {
      let o = h.object;
      while (o) {
        if (o.userData.interactive) return { object: o, data: o.userData.interactive, point: h.point };
        o = o.parent;
      }
    }
    return null;
  }

  const tmpBox = new THREE.Box3();
  const tmpV = new THREE.Vector3();
  function screenRect(object) {
    tmpBox.setFromObject(object);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const x of [tmpBox.min.x, tmpBox.max.x])
      for (const y of [tmpBox.min.y, tmpBox.max.y])
        for (const z of [tmpBox.min.z, tmpBox.max.z]) {
          tmpV.set(x, y, z).project(camera);
          const px = ((tmpV.x + 1) / 2) * innerWidth;
          const py = ((1 - tmpV.y) / 2) * innerHeight;
          minX = Math.min(minX, px); maxX = Math.max(maxX, px);
          minY = Math.min(minY, py); maxY = Math.max(maxY, py);
        }
    return { left: minX, top: minY, width: maxX - minX, height: maxY - minY };
  }

  const timer = new THREE.Timer();
  timer.connect(document);
  const tickers = [];
  const onTick = (fn) => tickers.push(fn);
  const base = new THREE.Vector3();

  let running = false;
  let raf = 0;
  let idleTimer = 0;
  let lastFrameAt = 0;
  let wasContinuous = false;
  function invalidate() {
    if (!running || document.hidden || raf) return;
    clearTimeout(idleTimer);
    raf = requestAnimationFrame(loop);
  }
  onAnimationFrame(invalidate);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    clearTimeout(idleTimer);
    raf = 0;
    wasContinuous = false;
    lastFrameAt = 0;
    adapt.reset();
    if (!document.hidden) invalidate();
  });
  renderer.domElement.addEventListener('webglcontextrestored', invalidate);

  function render(dt) {
    if (bloom.enabled && composer) composer.render(dt);
    else renderer.render(scene, camera);
  }
  function loop() {
    raf = 0;
    if (document.hidden) return;
    const started = performance.now();
    timer.update();
    const dt = Math.min(0.05, timer.getDelta());
    const t = timer.getElapsed();
    let active = false;
    for (const fn of tickers) if (fn(t, dt, view)) active = true;
    const parallaxOn = parallax.enabled && getMotionScale() >= 0.5;
    let settling = false;
    if (parallaxOn) {
      const k = 1 - Math.exp(-10 * dt);
      parallax.x = Math.abs(parallax.tx - parallax.x) < 0.001 ? parallax.tx : parallax.x + (parallax.tx - parallax.x) * k;
      parallax.y = Math.abs(parallax.ty - parallax.y) < 0.001 ? parallax.ty : parallax.y + (parallax.ty - parallax.y) * k;
      settling = parallax.x !== parallax.tx || parallax.y !== parallax.ty;
      base.copy(camera.position);
      const amp = view === 'desk' ? 0.012 : 0.028;
      camera.position.x += parallax.x * amp;
      camera.position.y -= parallax.y * amp * 0.6;
      camera.lookAt(look);
      render(dt);
      camera.position.copy(base);
    } else render(dt);
    const continuous = moving > 0 || active || settling;
    const renderCost = performance.now() - started;
    const cost = wasContinuous && continuous ? Math.max(renderCost, started - lastFrameAt) : renderCost;
    lastFrameAt = started;
    wasContinuous = continuous;
    if (continuous || view === 'shelf' || view === 'console') adapt.sample(cost);
    // Au bureau et à l'entrée, aucune image n'est recalculée une fois au repos.
    // La caméra et les gestes restent à la fréquence de l'écran.
    if (continuous) invalidate();
    else if (view === 'shelf' || view === 'console') {
      const interval = getMotionScale() < 0.5 ? 1000 : view === 'console' ? 100 : 1000 / 24;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(invalidate, interval);
    }
  }

  return {
    renderer,
    scene,
    camera,
    bloom,
    flyTo,
    flyPath,
    pick,
    setPickables,
    screenRect,
    onTick,
    setQuality,
    bumpShadow,
    invalidate,
    onQualityChange(fn) {
      onLevel = fn;
    },
    get quality() {
      return QUALITY[level];
    },
    get level() {
      return level;
    },
    get requested() {
      return requested;
    },
    get view() {
      return view;
    },
    set view(x) {
      view = x;
      invalidate();
    },
    look,
    parallax,
    useSpot(s) {
      spot = s;
    },
    start() {
      if (running) return;
      running = true;
      applyLevel(autoMode ? guessLevel() : requested, { silent: true });
      renderer.shadowMap.needsUpdate = true;
      adapt.reset();
      invalidate();
    },
    compile() {
      return renderer.compileAsync(scene, camera);
    },
  };
}

// Petite équirectangulaire en dégradé, source de l'environnement.
function gradientEnv() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 64);
  grd.addColorStop(0, '#34425c');
  grd.addColorStop(0.45, '#1a2232');
  grd.addColorStop(0.5, '#141a26');
  grd.addColorStop(1, '#0b0f17');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 64);
  // Deux bandeaux lumineux au plafond : un froid, un chaud (moins « tout cyan »).
  for (const [x, col] of [[40, 'rgba(120,200,235,.55)'], [96, 'rgba(255,214,160,.5)']]) {
    const r = g.createRadialGradient(x, 12, 0, x, 12, 44);
    r.addColorStop(0, col);
    r.addColorStop(1, 'transparent');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
