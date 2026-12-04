// Les fenêtres sont des feuilles posées sur le bureau.
// Le coin corné se soulève pour montrer ce qui est imprimé au dos :
// Plier (réduire), Déplier (agrandir), Jeter (fermer).
import { sfx } from '../audio.js';
import { getMotionScale } from '../tween.js';

const MIN_W = 320;
const MIN_H = 240;
const MARGIN = 14;
const BOTTOM_RESERVE = 78; // la rangée des feuilles pliées et la poignée du tiroir

export function createWindowManager({ layer, packets, fx }) {
  const wins = new Map();
  let z = 10;
  let cascade = 0;
  const reduce = () => getMotionScale() < 0.5;
  const ms = (v) => Math.max(1, v * getMotionScale());

  function area(spec) {
    const top = Math.max(MARGIN, spec?.topInset || 0);
    return { x: MARGIN, y: top, w: innerWidth - MARGIN * 2, h: innerHeight - top - BOTTOM_RESERVE };
  }

  function place(w, h, spec) {
    const a = area(spec);
    w = Math.min(w, a.w);
    h = Math.min(h, a.h);
    const off = (cascade++ % 6) * 28 - 70;
    const x = Math.round(a.x + (a.w - w) / 2 + off);
    const y = Math.round(a.y + (a.h - h) / 2 + off * 0.6);
    return { x: clamp(x, a.x, a.x + a.w - w), y: clamp(y, a.y, a.y + a.h - h), w, h };
  }

  function setRect(win, r) {
    win.rect = r;
    Object.assign(win.el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  }

  function focus(win) {
    if (!win) return;
    for (const w of wins.values()) w.el.classList.toggle('focused', w === win);
    win.el.style.zIndex = ++z;
    win.focusedAt = performance.now();
  }

  function focused() {
    let best = null;
    for (const w of wins.values()) if (!w.folded && (!best || w.focusedAt > best.focusedAt)) best = w;
    return best;
  }

  function open(spec, { fromRect } = {}) {
    if (spec.id && wins.has(spec.id)) {
      const w = wins.get(spec.id);
      if (w.folded) unfold(w);
      else {
        focus(w);
        if (spec.motion !== 'quiet') w.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.015)' }, { transform: 'scale(1)' }], { duration: ms(260) });
      }
      spec.onReopen?.(w);
      return w;
    }
    const el = document.createElement('section');
    el.className = `sheet ${spec.className || ''}`;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', spec.title);
    el.tabIndex = -1;
    el.style.setProperty('--accent', spec.accent || '#3fe6ff');
    el.innerHTML = `
      <div class="sheet-paper">
        <header class="sheet-head">
          <span class="sheet-tag">${spec.tag || ''}</span>
          <h2 class="sheet-title">${spec.title}</h2>
          <span class="sheet-meta">${spec.meta || ''}</span>
        </header>
        <div class="sheet-body"></div>
      </div>
      <div class="sheet-flap" aria-hidden="true">
        <div class="flap-menu">
          <button type="button" data-act="fold">Plier</button>
          <button type="button" data-act="max">Déplier</button>
          <button type="button" data-act="close">Jeter</button>
        </div>
      </div>
      <button type="button" class="sheet-corner" aria-label="Coin de la feuille : plier, déplier, jeter"></button>
      ${['n', 's', 'e', 'w', 'sw', 'se', 'nw'].map((d) => `<div class="rz rz-${d}" data-dir="${d}"></div>`).join('')}`;
    layer.appendChild(el);
    const win = { id: spec.id || `w${Math.random().toString(36).slice(2)}`, el, spec, folded: false, max: false, rect: null, prev: null, focusedAt: 0 };
    wins.set(win.id, win);
    const r = place(spec.width || 720, spec.height || 520, spec);
    setRect(win, r);
    focus(win);
    const body = el.querySelector('.sheet-body');
    spec.render?.(body, api(win));
    wireCorner(win);
    wireDrag(win);
    wireResize(win);
    el.addEventListener('pointerdown', () => focus(win), true);

    // Apparition : depuis l'objet d'origine (livre, enveloppe…) ou du bas du bureau.
    sfx.sheetIn();
    if (spec.motion === 'quiet') return win;
    if (fromRect && !reduce()) {
      const dx = fromRect.left + fromRect.width / 2 - (r.x + r.w / 2);
      const dy = fromRect.top + fromRect.height / 2 - (r.y + r.h / 2);
      const sx = Math.max(0.05, fromRect.width / r.w);
      const sy = Math.max(0.05, fromRect.height / r.h);
      el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.2, filter: 'brightness(2.4) blur(2px)' },
          { transform: `translate(${dx * 0.3}px, ${dy * 0.3 - 30}px) scale(${0.7 + sx * 0.3}) rotateX(8deg)`, opacity: 0.9, filter: 'brightness(1.5) blur(0)', offset: 0.55 },
          { transform: 'none', opacity: 1, filter: 'none' },
        ],
        { duration: ms(720), easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
    } else {
      el.animate(
        [
          { transform: 'translateY(60px) rotateX(24deg) scale(.94)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: ms(520), easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
    }
    return win;
  }

  function api(win) {
    return {
      win,
      close: () => discard(win),
      setTitle(t) {
        win.el.querySelector('.sheet-title').textContent = t;
      },
      setMeta(m) {
        win.el.querySelector('.sheet-meta').textContent = m;
      },
      setTag(t) {
        win.el.querySelector('.sheet-tag').textContent = t;
      },
      setAccent(c) {
        win.el.style.setProperty('--accent', c);
        win.spec.accent = c;
        if (win.packet) win.packet.style.setProperty('--accent', c);
      },
    };
  }

  // ——— Le coin corné ———
  function wireCorner(win) {
    const el = win.el;
    const corner = el.querySelector('.sheet-corner');
    const flap = el.querySelector('.sheet-flap');
    let timer = null;
    let leaveTimer = null;
    const lift = () => {
      if (el.classList.contains('lifted')) return;
      el.classList.add('lifted');
      sfx.unfold();
    };
    const drop = () => {
      if (!el.classList.contains('lifted')) return;
      el.classList.remove('lifted');
      sfx.sheetDown();
    };
    corner.addEventListener('pointerenter', () => {
      clearTimeout(leaveTimer);
      timer = setTimeout(lift, 320);
    });
    corner.addEventListener('pointerleave', () => {
      clearTimeout(timer);
      leaveTimer = setTimeout(() => !flap.matches(':hover') && drop(), 200);
    });
    corner.addEventListener('click', (e) => {
      e.stopPropagation();
      el.classList.contains('lifted') ? drop() : lift();
    });
    flap.addEventListener('pointerenter', () => clearTimeout(leaveTimer));
    flap.addEventListener('pointerleave', () => {
      leaveTimer = setTimeout(drop, 260);
    });
    flap.addEventListener('click', (e) => {
      const act = e.target.closest('button')?.dataset.act;
      if (!act) return;
      sfx.click();
      el.classList.remove('lifted');
      if (act === 'fold') fold(win);
      if (act === 'max') toggleMax(win);
      if (act === 'close') discard(win);
    });
  }

  // ——— Déplacer ———
  function wireDrag(win) {
    const head = win.el.querySelector('.sheet-head');
    head.addEventListener('dblclick', () => toggleMax(win));
    head.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button,input,textarea,select,a')) return;
      e.preventDefault();
      head.setPointerCapture(e.pointerId);
      const start = { x: e.clientX, y: e.clientY, r: { ...win.rect } };
      let moved = false;
      win.el.classList.add('dragging');
      const move = (ev) => {
        const dx = ev.clientX - start.x;
        const dy = ev.clientY - start.y;
        if (!moved && Math.hypot(dx, dy) > 3) {
          moved = true;
          sfx.sheetSlide();
          if (win.max) {
            // Une feuille dépliée que l'on tire reprend sa taille sous le pointeur.
            const p = win.prev || place(720, 520, win.spec);
            win.max = false;
            win.el.classList.remove('maxed');
            start.r = { x: ev.clientX - p.w / 2, y: ev.clientY - 20, w: p.w, h: p.h };
            start.x = ev.clientX;
            start.y = ev.clientY;
          }
        }
        if (!moved) return;
        const a = area(win.spec);
        const nx = clamp(start.r.x + (ev.clientX - start.x), -start.r.w + 120, innerWidth - 120);
        const ny = clamp(start.r.y + (ev.clientY - start.y), win.spec.topInset ? a.y : 0, a.y + a.h - 40);
        setRect(win, { ...start.r, x: nx, y: ny });
        // Légère inclinaison selon la vitesse : la feuille glisse sur le bureau.
        const tilt = clamp(ev.movementX * 0.15, -3, 3);
        win.el.style.setProperty('--tilt', `${tilt}deg`);
      };
      const up = (ev) => {
        head.removeEventListener('pointermove', move);
        head.removeEventListener('pointerup', up);
        head.removeEventListener('pointercancel', up);
        win.el.classList.remove('dragging');
        win.el.style.setProperty('--tilt', '0deg');
        if (!moved) return;
        sfx.sheetDown();
        // Lâchée au bord gauche ou droit : la feuille prend la moitié de l'écran.
        const a = area(win.spec);
        if (ev.clientX <= 6) snap(win, { x: a.x, y: a.y, w: a.w / 2 - 6, h: a.h });
        else if (ev.clientX >= innerWidth - 6) snap(win, { x: a.x + a.w / 2 + 6, y: a.y, w: a.w / 2 - 6, h: a.h });
      };
      head.addEventListener('pointermove', move);
      head.addEventListener('pointerup', up);
      head.addEventListener('pointercancel', up);
    });
  }

  function snap(win, r) {
    win.prev = { ...win.rect };
    animateRect(win, r);
  }

  // ——— Tirer un bord ———
  function wireResize(win) {
    win.el.querySelectorAll('.rz').forEach((h) => {
      h.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        h.setPointerCapture(e.pointerId);
        const d = h.dataset.dir;
        const s = { x: e.clientX, y: e.clientY, r: { ...win.rect } };
        win.max = false;
        win.el.classList.remove('maxed');
        win.el.classList.add('resizing');
        sfx.sheetSlide();
        const move = (ev) => {
          const dx = ev.clientX - s.x;
          const dy = ev.clientY - s.y;
          const r = { ...s.r };
          if (d.includes('e')) r.w = Math.max(MIN_W, s.r.w + dx);
          if (d.includes('s')) r.h = Math.max(MIN_H, s.r.h + dy);
          if (d.includes('w')) {
            r.w = Math.max(MIN_W, s.r.w - dx);
            r.x = s.r.x + (s.r.w - r.w);
          }
          if (d.includes('n')) {
            r.h = Math.max(MIN_H, s.r.h - dy);
            r.y = s.r.y + (s.r.h - r.h);
          }
          setRect(win, r);
        };
        const up = () => {
          h.removeEventListener('pointermove', move);
          h.removeEventListener('pointerup', up);
          win.el.classList.remove('resizing');
          sfx.sheetDown();
        };
        h.addEventListener('pointermove', move);
        h.addEventListener('pointerup', up);
      });
    });
  }

  function animateRect(win, r) {
    if (win.spec.motion === 'quiet') {
      setRect(win, r);
      return;
    }
    win.el.classList.add('animating');
    setRect(win, r);
    setTimeout(() => win.el.classList.remove('animating'), ms(420));
  }

  function toggleMax(win) {
    if (win.folded) return unfold(win);
    focus(win);
    if (win.max) {
      win.max = false;
      win.el.classList.remove('maxed');
      sfx.fold();
      animateRect(win, win.prev || place(720, 520, win.spec));
    } else {
      win.prev = { ...win.rect };
      win.max = true;
      win.el.classList.add('maxed');
      sfx.unfold();
      const a = area(win.spec);
      animateRect(win, { x: a.x, y: a.y, w: a.w, h: a.h });
    }
    const b = win.el.querySelector('[data-act="max"]');
    if (b) b.textContent = win.max ? 'Replier' : 'Déplier';
  }

  // ——— Plier : la feuille devient un petit paquet en bas du bureau ———
  function fold(win) {
    if (win.folded) return;
    win.folded = true;
    const packet = document.createElement('button');
    packet.type = 'button';
    packet.className = 'packet';
    if (win.spec.motion === 'quiet') packet.classList.add('packet-paper');
    packet.style.setProperty('--accent', win.spec.accent || '#3fe6ff');
    packet.innerHTML = `<span class="packet-tag">${win.spec.tag || ''}</span><span class="packet-title">${win.el.querySelector('.sheet-title').textContent}</span>`;
    packet.title = 'Déplier';
    packet.style.visibility = 'hidden';
    packets.appendChild(packet);
    win.packet = packet;
    packet.addEventListener('click', () => unfold(win));
    if (win.spec.motion === 'quiet') {
      win.el.hidden = true;
      packet.style.visibility = '';
      sfx.sheetDown();
      return;
    }
    const pr = packet.getBoundingClientRect();
    const r = win.rect;
    const dx = pr.left + pr.width / 2 - (r.x + r.w / 2);
    const dy = pr.top + pr.height / 2 - (r.y + r.h / 2);
    sfx.fold();
    const anim = win.el.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: 'perspective(1400px) rotateX(62deg) scale(.9, .5)', opacity: 1, offset: 0.3 },
        { transform: `perspective(1400px) translate(${dx * 0.5}px, ${dy * 0.5}px) rotateX(0deg) scale(${(pr.width / r.w) * 1.6}, ${(pr.height / r.h) * 1.6})`, opacity: 0.95, offset: 0.65 },
        { transform: `translate(${dx}px, ${dy}px) scale(${pr.width / r.w}, ${pr.height / r.h})`, opacity: 0.4 },
      ],
      { duration: ms(700), easing: 'cubic-bezier(.5,0,.2,1)' }
    );
    win.el.classList.add('folding');
    anim.onfinish = () => {
      win.el.hidden = true;
      win.el.classList.remove('folding');
      packet.style.visibility = '';
      packet.animate([{ transform: 'translateY(8px) scale(.9)' }, { transform: 'none' }], { duration: ms(240), easing: 'cubic-bezier(.2,1.4,.4,1)' });
    };
  }

  function unfold(win) {
    if (!win.folded) return;
    const packet = win.packet;
    if (win.spec.motion === 'quiet') {
      win.folded = false;
      win.el.hidden = false;
      focus(win);
      packet.remove();
      win.packet = null;
      sfx.sheetDown();
      return;
    }
    const pr = packet.getBoundingClientRect();
    win.folded = false;
    win.el.hidden = false;
    focus(win);
    const r = win.rect;
    const dx = pr.left + pr.width / 2 - (r.x + r.w / 2);
    const dy = pr.top + pr.height / 2 - (r.y + r.h / 2);
    sfx.unfold();
    win.el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${pr.width / r.w}, ${pr.height / r.h})`, opacity: 0.4 },
        { transform: 'perspective(1400px) rotateX(55deg) scale(.9, .5)', opacity: 1, offset: 0.55 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: ms(620), easing: 'cubic-bezier(.3,.7,.2,1)' }
    );
    packet.remove();
    win.packet = null;
  }

  // ——— Jeter : froissée en boule, puis dissoute en particules ———
  function discard(win) {
    if (win.closing) return;
    win.closing = true;
    if (win.spec.motion === 'quiet') {
      win.packet?.remove();
      sfx.sheetDown();
      finish();
      return;
    }
    if (win.folded) {
      win.packet?.remove();
      finish();
      return;
    }
    const r = win.el.getBoundingClientRect();
    sfx.crumple();
    sfx.dissolve();
    win.el.classList.add('crumpling');
    const anim = win.el.animate(
      [
        { transform: 'none', borderRadius: '0', opacity: 1, filter: 'none' },
        { transform: 'scale(.62) rotate(6deg)', borderRadius: '18%', opacity: 1, filter: 'brightness(1.2) contrast(1.2)', offset: 0.35 },
        { transform: 'scale(.24) rotate(-14deg)', borderRadius: '42%', opacity: 1, filter: 'brightness(1.6)', offset: 0.65 },
        { transform: 'scale(.1) rotate(25deg)', borderRadius: '50%', opacity: 0, filter: 'brightness(3) blur(3px)' },
      ],
      { duration: ms(620), easing: 'cubic-bezier(.6,0,.4,1)' }
    );
    setTimeout(() => fx.burst({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, win.spec.accent || '#3fe6ff', Math.min(220, (r.width * r.height) / 1800)), ms(400));
    anim.onfinish = finish;
    function finish() {
      win.el.remove();
      wins.delete(win.id);
      win.spec.onClose?.();
      focus(focused());
    }
  }

  function cycle() {
    const list = [...wins.values()].sort((a, b) => a.focusedAt - b.focusedAt);
    if (!list.length) return;
    const w = list[0];
    if (w.folded) unfold(w);
    else focus(w);
  }

  addEventListener('resize', () => {
    for (const w of wins.values()) {
      const a = area(w.spec);
      if (w.max) setRect(w, { x: a.x, y: a.y, w: a.w, h: a.h });
      else {
        // Après un changement de taille d'écran, chaque feuille revient entière sur le bureau.
        const r = { ...w.rect, w: Math.min(w.rect.w, a.w), h: Math.min(w.rect.h, a.h) };
        r.x = clamp(r.x, a.x, a.x + a.w - r.w);
        r.y = clamp(r.y, a.y, a.y + a.h - r.h);
        setRect(w, r);
      }
    }
  });

  return { open, fold, unfold, toggleMax, discard, focused, cycle, get: (id) => wins.get(id), all: () => [...wins.values()] };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Particules plein écran (désintégration, étincelles).
export function createFx(canvas) {
  const g = canvas.getContext('2d');
  let parts = [];
  let running = false;
  canvas.hidden = true;
  const resize = () => {
    if (!running) return;
    const ratio = Math.min(devicePixelRatio, 1.25);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  addEventListener('resize', resize);
  let last = 0;
  function frame(now) {
    // Pas de temps réel : une machine lente ne fait pas traîner les particules.
    const k = Math.min(4, (now - (last || now)) / 16.67 || 1);
    last = now;
    g.clearRect(0, 0, innerWidth, innerHeight);
    g.globalCompositeOperation = 'lighter';
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      p.life -= 0.016 * k;
      const drag = Math.pow(0.97, k);
      p.vx *= drag;
      p.vy = p.vy * drag - 0.05 * k;
      p.x += p.vx * k;
      p.y += p.vy * k;
      const a = Math.max(0, p.life / p.max);
      g.fillStyle = p.color;
      g.globalAlpha = a;
      g.fillRect(p.x, p.y, p.s * a + 0.5, p.s * a + 0.5);
    }
    g.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(frame);
    else {
      running = false;
      last = 0;
      g.clearRect(0, 0, innerWidth, innerHeight);
      canvas.hidden = true;
      canvas.width = canvas.height = 1;
    }
  }
  return {
    burst({ x, y }, color, n = 120) {
      if (getMotionScale() < 0.5) return;
      n = Math.min(n, 80);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 0.5 + Math.random() * 4.5;
        const life = 0.5 + Math.random() * 0.9;
        parts.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life, max: life, s: 1 + Math.random() * 3, color: Math.random() < 0.3 ? '#ffffff' : color });
      }
      if (!running) {
        running = true;
        canvas.hidden = false;
        resize();
        requestAnimationFrame(frame);
      }
    },
  };
}
