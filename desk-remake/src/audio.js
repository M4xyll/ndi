// Tous les sons du bureau sont synthétisés à la volée (Web Audio) :
// aucun fichier à charger, et chaque geste sonne un peu différemment.

let ctx = null;
let master = null;
let ambience = null;
let noiseBuf = null;
const state = { volume: 0.7, ambient: true, enabled: true };

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master = ctx.createGain();
  master.gain.value = state.volume;
  master.connect(comp).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  if (state.ambient) startAmbience();
}

export function setVolume(v) {
  state.volume = v;
  if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
}
export function getVolume() {
  return state.volume;
}
export function setAmbient(on) {
  state.ambient = on;
  if (!ctx) return;
  if (on) startAmbience();
  else stopAmbience();
}
export function isAmbient() {
  return state.ambient;
}

const r = (a, b) => a + Math.random() * (b - a);
const ok = () => ctx && state.enabled;

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

function noise({ dur = 0.3, type = 'bandpass', f0 = 1000, f1 = f0, q = 1, gain = 0.3, attack = 0.01, when = 0 }) {
  if (!ok()) return;
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const filt = ctx.createBiquadFilter();
  filt.type = type;
  filt.Q.value = q;
  filt.frequency.setValueAtTime(f0, t);
  filt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain();
  env(g, t, attack, gain, dur);
  src.connect(filt).connect(g).connect(master);
  src.start(t, Math.random());
  src.stop(t + attack + dur + 0.05);
}

function tone({ freq = 440, freq1 = freq, dur = 0.2, type = 'sine', gain = 0.2, attack = 0.005, when = 0, detune = 0 }) {
  if (!ok()) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  o.type = type;
  o.detune.value = detune;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t + dur);
  const g = ctx.createGain();
  env(g, t, attack, gain, dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + attack + dur + 0.05);
}

export const sfx = {
  hover() {
    tone({ freq: r(1900, 2100), dur: 0.04, type: 'sine', gain: 0.025 });
  },
  click() {
    tone({ freq: 2400, freq1: 1200, dur: 0.035, type: 'square', gain: 0.03 });
    noise({ dur: 0.03, f0: 5000, q: 2, gain: 0.05 });
  },
  tick() {
    noise({ dur: 0.02, f0: r(3000, 4000), q: 6, gain: 0.08 });
  },
  sheetIn() {
    noise({ dur: 0.35, f0: 600, f1: 2400, q: 0.7, gain: 0.12, attack: 0.08 });
    tone({ freq: 320, freq1: 640, dur: 0.3, gain: 0.04, type: 'triangle', attack: 0.05 });
  },
  sheetSlide() {
    noise({ dur: 0.18, f0: r(1500, 2200), f1: r(800, 1200), q: 0.6, gain: 0.05, attack: 0.03 });
  },
  sheetDown() {
    noise({ dur: 0.12, type: 'lowpass', f0: 900, f1: 300, q: 0.5, gain: 0.12 });
  },
  fold() {
    noise({ dur: 0.12, f0: 2600, f1: 1400, q: 1.5, gain: 0.1 });
    noise({ dur: 0.12, f0: 2200, f1: 1100, q: 1.5, gain: 0.1, when: 0.16 });
    tone({ freq: 180, freq1: 90, dur: 0.12, gain: 0.08, when: 0.3 });
  },
  unfold() {
    noise({ dur: 0.14, f0: 1200, f1: 2600, q: 1.5, gain: 0.09 });
    noise({ dur: 0.14, f0: 1300, f1: 2800, q: 1.5, gain: 0.09, when: 0.14 });
  },
  crumple() {
    for (let i = 0; i < 14; i++) noise({ dur: r(0.02, 0.06), f0: r(1500, 6000), q: r(1, 4), gain: r(0.05, 0.14), when: i * r(0.025, 0.045) });
  },
  dissolve() {
    for (let i = 0; i < 10; i++) tone({ freq: r(1200, 3600), dur: 0.12, gain: 0.025, when: 0.35 + i * 0.03, type: 'sine' });
    noise({ dur: 0.7, f0: 3000, f1: 9000, q: 0.8, gain: 0.06, when: 0.3, attack: 0.1 });
  },
  bookOut() {
    noise({ dur: 0.25, f0: 500, f1: 900, q: 1, gain: 0.12, attack: 0.03 });
  },
  bookDown() {
    tone({ freq: 110, freq1: 55, dur: 0.25, gain: 0.25 });
    noise({ dur: 0.1, type: 'lowpass', f0: 600, f1: 200, gain: 0.15 });
  },
  bookOpen() {
    noise({ dur: 0.4, f0: 900, f1: 2600, q: 0.8, gain: 0.08, attack: 0.08 });
    tone({ freq: 660, dur: 0.6, gain: 0.04, attack: 0.15 });
    tone({ freq: 990, dur: 0.6, gain: 0.03, attack: 0.2 });
  },
  pageTurn() {
    noise({ dur: 0.22, f0: 1400, f1: 3200, q: 0.9, gain: 0.08, attack: 0.04 });
  },
  drawerOut() {
    noise({ dur: 0.45, type: 'lowpass', f0: 300, f1: 700, q: 1, gain: 0.25, attack: 0.05 });
    tone({ freq: 70, freq1: 90, dur: 0.45, gain: 0.08, type: 'triangle' });
    tone({ freq: 140, freq1: 70, dur: 0.12, gain: 0.18, when: 0.45 });
    noise({ dur: 0.05, f0: 2500, q: 3, gain: 0.1, when: 0.45 });
  },
  drawerIn() {
    noise({ dur: 0.4, type: 'lowpass', f0: 700, f1: 300, q: 1, gain: 0.22, attack: 0.05 });
    tone({ freq: 120, freq1: 50, dur: 0.18, gain: 0.25, when: 0.4 });
    noise({ dur: 0.06, f0: 1800, q: 2, gain: 0.12, when: 0.4 });
  },
  whoosh() {
    noise({ dur: 0.6, f0: 300, f1: 1400, q: 0.7, gain: 0.07, attack: 0.25 });
  },
  door() {
    tone({ freq: 55, freq1: 40, dur: 1.6, gain: 0.25, type: 'sawtooth', attack: 0.2 });
    noise({ dur: 1.5, f0: 2000, f1: 500, q: 0.6, gain: 0.12, attack: 0.3 });
    noise({ dur: 0.08, f0: 4000, q: 3, gain: 0.15 });
    tone({ freq: 880, dur: 0.15, gain: 0.06 });
    tone({ freq: 1320, dur: 0.3, gain: 0.05, when: 0.12 });
  },
  doorShut() {
    noise({ dur: 1.2, f0: 600, f1: 2400, q: 0.6, gain: 0.1, attack: 0.3 });
    tone({ freq: 80, freq1: 40, dur: 0.4, gain: 0.35, when: 1.2 });
    noise({ dur: 0.06, f0: 3000, q: 3, gain: 0.15, when: 1.2 });
  },
  denied() {
    tone({ freq: 220, dur: 0.12, type: 'square', gain: 0.05 });
    tone({ freq: 180, dur: 0.18, type: 'square', gain: 0.05, when: 0.14 });
  },
  chime() {
    [880, 1318, 1760].forEach((f, i) => tone({ freq: f, dur: 1.2, gain: 0.05, when: i * 0.09, attack: 0.01 }));
  },
  letterDrop() {
    noise({ dur: 0.3, f0: 2000, f1: 600, q: 0.8, gain: 0.08 });
    tone({ freq: 300, freq1: 150, dur: 0.12, gain: 0.12, when: 0.28 });
  },
  lever() {
    noise({ dur: 0.06, f0: 2500, q: 4, gain: 0.15 });
    tone({ freq: 400, freq1: 200, dur: 0.08, type: 'square', gain: 0.05 });
    tone({ freq: 160, freq1: 90, dur: 0.1, gain: 0.15, when: 0.06 });
  },
  knob() {
    noise({ dur: 0.015, f0: r(3500, 5000), q: 8, gain: 0.06 });
  },
  keyTurn() {
    noise({ dur: 0.05, f0: 3000, q: 5, gain: 0.12 });
    noise({ dur: 0.05, f0: 2400, q: 5, gain: 0.12, when: 0.12 });
    tone({ freq: 140, freq1: 80, dur: 0.1, gain: 0.15, when: 0.2 });
  },
  power() {
    tone({ freq: 400, freq1: 60, dur: 0.9, type: 'sawtooth', gain: 0.08 });
  },
  boot() {
    tone({ freq: 60, freq1: 120, dur: 1.4, type: 'sawtooth', gain: 0.06, attack: 0.4 });
    tone({ freq: 523, dur: 0.6, gain: 0.04, when: 1.1 });
    tone({ freq: 784, dur: 0.9, gain: 0.04, when: 1.25 });
  },
  whale() {
    tone({ freq: 140, freq1: 260, dur: 1.6, gain: 0.08, attack: 0.5, type: 'sine' });
    tone({ freq: 260, freq1: 120, dur: 2, gain: 0.06, attack: 0.6, when: 1.6, type: 'sine' });
  },
};

function startAmbience() {
  if (!ctx || ambience) return;
  const g = ctx.createGain();
  g.gain.value = 0;
  g.gain.setTargetAtTime(0.05, ctx.currentTime, 2);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 380;
  const oscs = [55, 55.4, 82.4, 110.3].map((f, i) => {
    const o = ctx.createOscillator();
    o.type = i < 2 ? 'sawtooth' : 'sine';
    o.frequency.value = f;
    const og = ctx.createGain();
    og.gain.value = i < 2 ? 0.25 : 0.4;
    o.connect(og).connect(lp);
    o.start();
    return o;
  });
  // Un souffle lent qui fait « respirer » la pièce.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoG = ctx.createGain();
  lfoG.gain.value = 120;
  lfo.connect(lfoG).connect(lp.frequency);
  lfo.start();
  const air = ctx.createBufferSource();
  air.buffer = noiseBuf;
  air.loop = true;
  const airF = ctx.createBiquadFilter();
  airF.type = 'bandpass';
  airF.frequency.value = 700;
  airF.Q.value = 0.4;
  const airG = ctx.createGain();
  airG.gain.value = 0.08;
  air.connect(airF).connect(airG).connect(g);
  air.start();
  lp.connect(g).connect(master);
  ambience = { g, nodes: [...oscs, lfo, air] };
}

function stopAmbience() {
  if (!ambience) return;
  const a = ambience;
  ambience = null;
  a.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
  setTimeout(() => a.nodes.forEach((n) => n.stop()), 2000);
}
