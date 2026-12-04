// Petites animations à base de requestAnimationFrame, renvoyant des promesses.

export const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  outBack: (t) => {
    const c1 = 1.4;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
};

let motionScale = 1;
const frameListeners = new Set();
export function onAnimationFrame(fn) {
  frameListeners.add(fn);
  return () => frameListeners.delete(fn);
}
export function setMotionScale(s) {
  motionScale = s;
}
export function getMotionScale() {
  return motionScale;
}

export function tween({ dur = 600, easing = ease.inOut, update, delay = 0 }) {
  return new Promise((resolve) => {
    const d = Math.max(1, dur * motionScale);
    let start = null;
    const step = (now) => {
      if (start === null) start = now + delay * motionScale;
      const k = Math.min(1, Math.max(0, (now - start) / d));
      update(easing(k), k);
      for (const fn of frameListeners) fn();
      if (k < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms * motionScale));
export const lerp = (a, b, t) => a + (b - a) * t;
