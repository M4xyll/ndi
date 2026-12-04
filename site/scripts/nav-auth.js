(() => {
  const link = document.querySelector('[data-auth-link]');
  if (!link) return;
  fetch('/api/account')
    .then(response => response.ok ? response.json() : null)
    .then(result => {
      if (result?.user) {
        link.href = './compte.html';
        link.textContent = 'Mon compte';
      } else {
        link.href = './connexion.html';
        link.textContent = 'Connexion';
      }
    })
    .catch(() => {});
})();
