// Le pupitre : vu-mètres à aiguille, bouton de volume, curseurs, leviers,
// sélecteur de graphismes, bouton LOCK et clé qui déverrouille ÉTEINDRE.
import { sfx } from '../audio.js';

export function createConsole({ root, ctl, QUALITY, stage }) {
  const s = ctl.settings;
  const knob = root.querySelector('.knob');
  const cap = knob.querySelector('.knob-cap');
  const meters = [...root.querySelectorAll('canvas[data-meter]')].map((c) => ({ c, g: c.getContext('2d'), kind: c.dataset.meter, needle: 0 }));
  const rotary = root.querySelector('.cp-rotary');
  const offBtn = root.querySelector('[data-cmd="off"]');
  const keyslot = root.querySelector('.keyslot');
  let keyTurned = false;

  // ——— Volume : bouton rotatif ———
  const KMIN = -135;
  const KMAX = 135;
  const drawKnob = () => {
    cap.style.transform = `rotate(${KMIN + (KMAX - KMIN) * s.volume}deg)`;
    knob.setAttribute('aria-valuenow', Math.round(s.volume * 100));
  };
  let lastStep = -1;
  const setVol = (v) => {
    v = Math.max(0, Math.min(1, v));
    const step = Math.round(v * 30);
    if (step !== lastStep) {
      sfx.knob();
      lastStep = step;
    }
    ctl.set('volume', v);
    drawKnob();
  };
  knob.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    knob.setPointerCapture(e.pointerId);
    const r = knob.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const startY = e.clientY;
    const startV = s.volume;
    const move = (ev) => {
      // On peut tourner autour du bouton ou glisser verticalement.
      const ang = (Math.atan2(ev.clientX - cx, cy - ev.clientY) * 180) / Math.PI;
      const byAngle = Math.hypot(ev.clientX - cx, ev.clientY - cy) > r.width * 0.35 && Math.abs(ang) <= 140;
      setVol(byAngle ? (ang - KMIN) / (KMAX - KMIN) : startV + (startY - ev.clientY) / 180);
    };
    const up = () => {
      knob.removeEventListener('pointermove', move);
      knob.removeEventListener('pointerup', up);
    };
    knob.addEventListener('pointermove', move);
    knob.addEventListener('pointerup', up);
  });
  knob.addEventListener('wheel', (e) => {
    e.preventDefault();
    setVol(s.volume - Math.sign(e.deltaY) * 0.04);
  }, { passive: false });
  knob.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') setVol(s.volume + 0.05);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') setVol(s.volume - 0.05);
    else return;
    e.preventDefault();
  });

  // ——— Curseurs ———
  root.querySelectorAll('input[data-set]').forEach((inp) => {
    inp.addEventListener('input', () => {
      ctl.set(inp.dataset.set, Number(inp.value));
      if (Math.random() < 0.4) sfx.knob();
    });
  });

  // ——— Leviers ———
  root.querySelectorAll('.lever').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.dataset.toggle;
      ctl.set(k, !s[k]);
      sfx.lever();
    });
  });

  // ——— Graphismes ———
  rotary.innerHTML = Object.entries(QUALITY)
    .map(([k, q]) => `<button type="button" role="radio" data-q="${k}">${q.label}</button>`)
    .join('') + '<span class="rot-pointer"></span>';
  rotary.addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (!b) return;
    sfx.lever();
    ctl.set('quality', b.dataset.q);
  });

  // ——— LOCK, clé, ÉTEINDRE ———
  root.querySelector('[data-cmd="lock"]').addEventListener('click', () => {
    sfx.click();
    ctl.lock();
  });
  const turnKey = () => {
    keyTurned = !keyTurned;
    keyslot.classList.toggle('turned', keyTurned);
    offBtn.disabled = !keyTurned;
    sfx.keyTurn();
  };
  keyslot.addEventListener('click', turnKey);
  keyslot.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), turnKey()));
  offBtn.addEventListener('click', () => {
    if (!keyTurned) return sfx.denied();
    turnKey();
    ctl.shutdown();
  });

  function sync() {
    drawKnob();
    root.querySelectorAll('input[data-set]').forEach((inp) => (inp.value = s[inp.dataset.set]));
    root.querySelectorAll('.lever').forEach((b) => b.setAttribute('aria-pressed', String(!!s[b.dataset.toggle])));
    const keys = Object.keys(QUALITY);
    rotary.querySelectorAll('[data-q]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.q === s.quality)));
    rotary.style.setProperty('--rot', `${-60 + (keys.indexOf(s.quality) / (keys.length - 1)) * 120}deg`);
    // En mode Auto, on affiche le niveau réellement appliqué.
    const auto = rotary.querySelector('[data-q="auto"]');
    if (auto && stage) auto.textContent = s.quality === 'auto' ? `Auto · ${QUALITY[stage.level]?.label || ''}` : 'Auto';
  }
  sync();

  // ——— Vu-mètres ———
  const visitors = { v: 0.4 };
  function drawMeter(m, value, t) {
    const { g, c } = m;
    const w = c.width;
    const h = c.height;
    m.needle += (value - m.needle) * 0.08;
    g.clearRect(0, 0, w, h);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#f4e7c5');
    bg.addColorStop(1, '#d9c79c');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h + 30;
    const R = 140;
    const a0 = -Math.PI / 2 - 0.75;
    const a1 = -Math.PI / 2 + 0.75;
    g.lineWidth = 2;
    g.strokeStyle = '#2a2418';
    g.beginPath();
    g.arc(cx, cy, R - 30, a0, a1);
    g.stroke();
    g.strokeStyle = '#b8312a';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy, R - 34, a0 + (a1 - a0) * 0.8, a1);
    g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = '#2a2418';
    g.fillStyle = '#2a2418';
    g.font = '600 11px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    for (let i = 0; i <= 10; i++) {
      const a = a0 + ((a1 - a0) * i) / 10;
      const r1 = R - 30;
      const r2 = r1 + (i % 5 === 0 ? 14 : 8);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      g.stroke();
      if (i % 5 === 0) g.fillText(String(i * 10), cx + Math.cos(a) * (r2 + 10), cy + Math.sin(a) * (r2 + 10));
    }
    const a = a0 + (a1 - a0) * Math.max(0, Math.min(1.02, m.needle));
    g.strokeStyle = '#111';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8));
    g.stroke();
    // Verre et lumière intérieure.
    const glass = g.createLinearGradient(0, 0, w, h);
    glass.addColorStop(0, 'rgba(255,255,255,0.35)');
    glass.addColorStop(0.4, 'rgba(255,255,255,0)');
    glass.addColorStop(1, 'rgba(255,170,60,0.12)');
    g.fillStyle = glass;
    g.fillRect(0, 0, w, h);
    void t;
  }

  return {
    sync,
    tick(t, visible) {
      if (!visible) return;
      visitors.v += (Math.random() - 0.5) * 0.02;
      visitors.v = Math.max(0.15, Math.min(0.85, visitors.v));
      for (const m of meters) {
        let v = 0;
        if (m.kind === 'lamp') v = ctl.lampOn ? s.lamp * 0.95 + Math.sin(t * 9) * 0.004 : 0;
        if (m.kind === 'audio') v = s.volume * (0.55 + Math.abs(Math.sin(t * 3.1) * Math.sin(t * 1.7)) * 0.45);
        if (m.kind === 'visitors') v = visitors.v;
        drawMeter(m, v, t);
      }
    },
  };
}
