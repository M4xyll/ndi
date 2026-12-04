/* Luciole, guide contextuel du musée. Aucune donnée de formulaire n'est enregistrée. */
(() => {
  const storageKey = 'luciole-preferences';
  const defaults = { frequency: 'discrete', muted: false, reduced: false };
  let preferences = { ...defaults };
  try { preferences = { ...defaults, ...JSON.parse(localStorage.getItem(storageKey) || '{}') }; } catch (_) { /* Stockage indisponible : préférences pour cette visite. */ }
  if (!['discrete', 'normal', 'talkative'].includes(preferences.frequency)) preferences.frequency = 'discrete';

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = './styles/clippy.css';
  document.head.append(css);

  const widget = document.createElement('aside');
  widget.className = 'luciole';
  widget.setAttribute('aria-label', 'Luciole, guide du musée');
  widget.innerHTML = `
    <button class="luciole-toggle" type="button" aria-expanded="false" aria-controls="luciole-panel" aria-label="Ouvrir Luciole, guide du musée">
      <span class="luciole-character" aria-hidden="true"><span class="luciole-eyes">••</span></span><span>Luciole</span>
    </button>
    <section class="luciole-panel" id="luciole-panel" hidden aria-label="Aide de Luciole">
      <header class="luciole-header"><div><strong>Luciole</strong><small>Votre guide du musée</small></div><button type="button" class="luciole-close" aria-label="Réduire Luciole">−</button></header>
      <div class="luciole-message" role="status" aria-live="polite"></div>
      <button class="luciole-action" type="button" hidden></button>
      <details class="luciole-settings"><summary>Réglages</summary>
        <label for="luciole-frequency">Fréquence des conseils</label>
        <select id="luciole-frequency"><option value="discrete">Discrète</option><option value="normal">Équilibrée</option><option value="talkative">Bavarde</option></select>
        <label class="luciole-mute"><input type="checkbox"> Faire taire les conseils automatiques</label>
        <p>Vous pouvez toujours ouvrir Luciole pour demander de l’aide.</p>
      </details>
    </section>`;
  document.body.append(widget);
  const panel = widget.querySelector('.luciole-panel');
  const toggle = widget.querySelector('.luciole-toggle');
  const message = widget.querySelector('.luciole-message');
  const action = widget.querySelector('.luciole-action');
  const frequency = widget.querySelector('select');
  const mute = widget.querySelector('input');
  const pageName = location.pathname.split('/').pop().toLowerCase();
  const pageType = pageName === 'inscription.html' ? 'signup'
    : pageName === 'connexion.html' ? 'login'
      : pageName === 'compte.html' ? 'account'
        : 'museum';
  let currentAction = null;
  let lastAutomatic = 0;
  let idleTimer;
  let idleShown = false;

  function save() { try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch (_) { /* Le guide reste utilisable sans stockage. */ } }
  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    preferences.reduced = !open;
    save();
  }
  function show(text, label, callback, automatic = false, importance = 'normal') {
    if (automatic) {
      if (preferences.muted || preferences.reduced) return;
      if (importance === 'idle' && preferences.frequency === 'discrete') return;
      const interval = { discrete: 60000, normal: 20000, talkative: 5000 }[preferences.frequency];
      if (importance !== 'error' && Date.now() - lastAutomatic < interval) return;
      lastAutomatic = Date.now();
    }
    message.textContent = text;
    action.hidden = !callback;
    action.textContent = label || '';
    currentAction = callback || null;
    if (automatic) setOpen(true);
  }
  function openAccountAccess() {
    const accountLink = document.querySelector('[data-auth-link]');
    if (accountLink?.href) {
      window.location.href = accountLink.href;
      return;
    }
    window.location.href = './connexion.html';
  }
  function focusTarget(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.focus({ preventScroll: true });
  }
  function defaultHelp() {
    if (pageType === 'signup') {
      show('Je peux vous guider pendant la création de votre compte. Commencez par choisir un nom d’utilisateur.', 'Commencer', () => focusTarget('#username'));
      return;
    }
    if (pageType === 'login') {
      show('Connectez-vous avec votre nom d’utilisateur ou votre adresse e-mail.', 'Aller à l’identifiant', () => focusTarget('#identifier'));
      return;
    }
    if (pageType === 'account') {
      show('Dans cet espace, vous pouvez consulter vos informations, changer votre mot de passe ou supprimer votre compte.', 'Changer mon mot de passe', () => focusTarget('#current-password'));
      return;
    }
    show('Bienvenue au musée ! Votre accès au compte se trouve dans la barre de navigation.', 'Ouvrir mon accès', openAccountAccess);
  }
  toggle.addEventListener('click', () => {
    const opening = panel.hidden;
    setOpen(opening);
    if (opening && !message.textContent) defaultHelp();
  });
  widget.querySelector('.luciole-close').addEventListener('click', () => { setOpen(false); toggle.focus(); });
  action.addEventListener('click', () => currentAction?.());
  frequency.value = preferences.frequency;
  mute.checked = preferences.muted;
  frequency.addEventListener('change', () => { preferences.frequency = frequency.value; save(); });
  mute.addEventListener('change', () => { preferences.muted = mute.checked; save(); });

  if (pageType === 'signup') {
    const username = document.querySelector('#username');
    const password = document.querySelector('#password');
    if (username && password) {
      username.addEventListener('blur', () => {
        if (!username.value.trim()) show('Le nom d’utilisateur est vide. Choisissez-en un pour créer votre compte.', 'Revenir au champ', () => username.focus(), true, 'error');
      });
      password.addEventListener('focus', () => {
        show('Choisissez un mot de passe unique d’au moins 12 caractères. Une phrase facile à retenir fonctionne bien.', null, null, true);
      });
      password.addEventListener('blur', () => {
        if (password.value && password.value.length < 12) show('Votre mot de passe fait moins de 12 caractères. Une phrase plus longue sera plus difficile à deviner.', 'Améliorer le mot de passe', () => password.focus(), true, 'error');
      });
    }
  }
  if (pageType === 'login') {
    document.querySelector('#password')?.addEventListener('focus', () => {
      show('Saisissez le mot de passe de votre compte. Il reste masqué et n’est jamais affiché par Luciole.', null, null, true);
    });
  }
  if (pageType === 'account') {
    document.querySelector('#new-password')?.addEventListener('focus', () => {
      show('Votre nouveau mot de passe doit comporter au moins 12 caractères et être différent de l’ancien.', null, null, true);
    });
    document.querySelector('#delete-password')?.addEventListener('focus', () => {
      show('La suppression est définitive. Votre mot de passe sert à confirmer que vous êtes bien à l’origine de la demande.', null, null, true, 'error');
    });
  }
  function resetIdle() {
    clearTimeout(idleTimer);
    if (!idleShown) idleTimer = setTimeout(() => {
      idleShown = true;
      if (pageType === 'signup') show('Besoin d’aide ? Commencez par choisir un nom d’utilisateur.', 'Aller au nom d’utilisateur', () => document.querySelector('#username')?.focus(), true, 'idle');
      else if (pageType === 'login') show('Vous pouvez utiliser votre nom d’utilisateur ou votre e-mail pour vous connecter.', 'Aller à l’identifiant', () => document.querySelector('#identifier')?.focus(), true, 'idle');
      else if (pageType === 'account') show('Vous pouvez vous déconnecter sans supprimer votre compte grâce au bouton au milieu de la page.', 'Voir le bouton', () => focusTarget('#logout'), true, 'idle');
      else show('Votre accès au compte se trouve dans la barre de navigation.', 'Ouvrir mon accès', openAccountAccess, true, 'idle');
    }, 45000);
  }
  ['pointerdown', 'keydown'].forEach(event => document.addEventListener(event, resetIdle, { passive: true }));
  resetIdle();
  if (!preferences.reduced && !preferences.muted) {
    defaultHelp();
    setOpen(true);
    lastAutomatic = Date.now();
  }
})();
