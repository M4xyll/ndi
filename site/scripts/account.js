(() => {
  const wrapper = document.querySelector('.account-wrapper');

  async function api(url, options = {}) {
    const response = await fetch(url, options);
    const text = await response.text();
    let result;
    try { result = JSON.parse(text); }
    catch { throw new Error('Réponse invalide du serveur. Ouvrez le site depuis http://127.0.0.1:3000.'); }
    if (!response.ok) throw Object.assign(new Error(result.error || 'Une erreur est survenue.'), { status: response.status });
    return result;
  }

  function showMessage(form, text, success = false) {
    const message = form.querySelector('.form-message');
    message.textContent = text;
    message.classList.toggle('success', success);
  }

  async function loadAccount() {
    try {
      const { user } = await api('/api/account');
      document.querySelectorAll('[data-account-username]').forEach(element => { element.textContent = user.username; });
      document.querySelector('[data-account-email]').textContent = user.email;
      document.querySelector('[data-account-points]').textContent = user.points;
      document.querySelector('[data-account-created]').textContent = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(new Date(user.createdAt));
      const adminLink = document.querySelector('[data-admin-link]');
      if (adminLink) adminLink.hidden = user.role !== 'admin';
      wrapper.hidden = false;
    } catch (error) {
      if (error.status === 401) window.location.replace('./connexion.html');
      else {
        wrapper.hidden = false;
        wrapper.innerHTML = '<section class="auth-card"><h1>Erreur</h1><p>Impossible de charger votre compte.</p></section>';
      }
    }
  }

  const passwordForm = document.getElementById('password-form');
  passwordForm.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(passwordForm));
    if (data.newPassword !== data.confirmation) return showMessage(passwordForm, 'Les nouveaux mots de passe ne correspondent pas.');
    const button = passwordForm.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const result = await api('/api/account/password', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: data.currentPassword, newPassword: data.newPassword })
      });
      passwordForm.reset(); showMessage(passwordForm, result.message, true);
    } catch (error) { showMessage(passwordForm, error.message); }
    finally { button.disabled = false; }
  });

  document.getElementById('logout').addEventListener('click', async event => {
    event.currentTarget.disabled = true;
    try { await api('/api/auth/logout', { method: 'POST' }); }
    finally { window.location.replace('./connexion.html'); }
  });

  const deleteForm = document.getElementById('delete-form');
  deleteForm.addEventListener('submit', async event => {
    event.preventDefault();
    const confirmed = window.confirm('Supprimer définitivement votre compte ? Cette action est irréversible.');
    if (!confirmed) return;
    const button = deleteForm.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(deleteForm));
      await api('/api/account', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      window.location.replace('./index.html');
    } catch (error) { showMessage(deleteForm, error.message); button.disabled = false; }
  });

  loadAccount();
})();
