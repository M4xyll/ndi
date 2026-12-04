(() => {
  const form = document.querySelector('[data-auth-form]');
  if (!form) return;
  const message = form.querySelector('.form-message');
  const submitButton = form.querySelector('[type="submit"]');

  async function readApiResponse(response) {
    const text = await response.text();
    if (!text) {
      throw new Error('Le serveur n’a renvoyé aucune donnée. Ouvrez le site depuis http://127.0.0.1:3000.');
    }
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('La réponse ne vient pas du backend. Ouvrez le site depuis http://127.0.0.1:3000.');
    }
  }

  document.querySelectorAll('[data-toggle-password]').forEach(button => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.togglePassword);
      const visible = input.type === 'text';
      input.type = visible ? 'password' : 'text';
      button.textContent = visible ? 'Afficher' : 'Masquer';
    });
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    message.textContent = '';
    const data = Object.fromEntries(new FormData(form));
    const mode = form.dataset.authForm;
    if (mode === 'signup' && data.password !== data.passwordConfirmation) {
      message.textContent = 'Les deux mots de passe ne correspondent pas.';
      return;
    }

    submitButton.disabled = true;
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || 'Une erreur est survenue.');
      message.classList.add('success');
      message.textContent = result.message;
      if (mode === 'signup' && result.pending) {
        form.reset();
        return;
      }
      const requestedPage = new URLSearchParams(window.location.search).get('next');
      const destination = requestedPage && /^[a-z0-9_-]+\.html$/i.test(requestedPage)
        ? `./${requestedPage}`
        : './compte.html';
      window.location.replace(destination);
    } catch (error) {
      message.classList.remove('success');
      message.textContent = error.message === 'Failed to fetch'
        ? 'Serveur inaccessible. Lancez le site avec le serveur Node.'
        : error.message;
    } finally {
      submitButton.disabled = false;
    }
  });
})();
