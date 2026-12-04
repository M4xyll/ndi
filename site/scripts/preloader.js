/** Affiche un préchargeur jusqu'au chargement des ressources de la page. */
export function createPreloader({ gif = '', title = 'Votre Litha expresso se prépare...', subtitle = 'Encore quelques instants.', devMode = false } = {}) {
  const startedAt = Date.now();
  const overlay = document.createElement('div');
  overlay.className = 'coffee-preloader';
  overlay.innerHTML = `<div class="coffee-preloader__card"><p class="coffee-preloader__eyebrow">UN INSTANT</p><h1></h1><div class="coffee-preloader__visual"></div><div class="coffee-preloader__heading"><div><strong>Chargement en cours</strong><p></p></div><output>0 %</output></div><div class="coffee-preloader__progress" role="progressbar" aria-label="Chargement de la page" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div><div class="coffee-preloader__scale"><span>DÉBUT</span><span>TERMINÉ</span></div></div>`;
  overlay.querySelector('h1').textContent = title;
  overlay.querySelector('.coffee-preloader__heading p').textContent = subtitle;
  const visual = overlay.querySelector('.coffee-preloader__visual');
  if (gif) {
    const image = document.createElement('img');
    image.src = gif;
    image.alt = 'Machine à café en préparation';
    visual.append(image);
  } else {
    visual.textContent = '☕';
    visual.setAttribute('aria-hidden', 'true');
  }
  const progress = overlay.querySelector('.coffee-preloader__progress');
  const output = overlay.querySelector('output');
  const segments = Array.from({ length: 20 }, () => {
    const segment = document.createElement('div');
    const fill = document.createElement('span');
    segment.append(fill);
    progress.append(segment);
    return fill;
  });
  document.body.append(overlay);
  function setProgress(value) {
    const amount = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
    progress.style.setProperty('--coffee-progress-color', amount < 25 ? '#dd6257' : amount < 50 ? '#e99a4e' : amount < 75 ? '#dfbd49' : '#79a979');
    progress.setAttribute('aria-valuenow', amount);
    output.textContent = `${amount} %`;
    segments.forEach((segment, index) => { segment.style.width = `${Math.min(100, Math.max(0, (amount - index * 5) * 20))}%`; });
  }
  setProgress(0);
  const images = Array.from(document.images).filter(image => !overlay.contains(image));
  let loaded = images.filter(image => image.complete).length;
  const update = () => {
    if (!devMode) setProgress(images.length ? loaded / images.length * 90 : 0);
  };
  images.filter(image => !image.complete).forEach(image => {
    const done = () => { loaded += 1; update(); };
    image.addEventListener('load', done, { once: true });
    image.addEventListener('error', done, { once: true });
  });
  update();
  let animationId;
  if (devMode) {
    const animate = () => {
      setProgress(Math.min(99, (Date.now() - startedAt) / 5000 * 100));
      animationId = requestAnimationFrame(animate);
    };
    animate();
  }
  const finish = () => {
    if (devMode) cancelAnimationFrame(animationId);
    setProgress(100);
    overlay.classList.add('coffee-preloader--finished');
    overlay.addEventListener('transitionend', () => overlay.remove(), { once: true });
    setTimeout(() => overlay.remove(), 600);
  };
  const finishWhenReady = () => {
    const elapsed = Date.now() - startedAt;
    const delay = devMode ? Math.max(0, 5000 - elapsed) : 0;
    setTimeout(finish, delay);
  };
  if (document.readyState === 'complete') finishWhenReady();
  else window.addEventListener('load', finishWhenReady, { once: true });
}
