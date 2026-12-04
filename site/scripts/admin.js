(() => {
  const list = document.getElementById('admin-users');
  const message = document.getElementById('admin-message');

  async function api(url, options = {}) {
    const response = await fetch(url, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(result.error || 'Une erreur est survenue.'), { status: response.status });
    return result;
  }

  function escapeHtml(value) {
    const node = document.createElement('span'); node.textContent = value; return node.innerHTML;
  }

  async function updateStatus(id, status) {
    message.textContent = '';
    try {
      const result = await api(`/api/admin/users/${encodeURIComponent(id)}/status`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status })
      });
      message.classList.add('success'); message.textContent = result.message; await load();
    } catch (error) { message.classList.remove('success'); message.textContent = error.message; }
  }

  async function load() {
    try {
      const { users } = await api('/api/admin/users');
      const ordered = [...users].sort((a, b) => (a.status === 'pending' ? -1 : 1) - (b.status === 'pending' ? -1 : 1));
      list.innerHTML = ordered.map(user => `<article class="admin-user"><header><h2>${escapeHtml(user.username)}</h2><span class="status-badge ${user.status}">${escapeHtml(user.status)}</span></header><p>${escapeHtml(user.email)} · ${user.role === 'admin' ? 'Administrateur' : 'Visiteur'} · ${user.points} points</p>${user.role !== 'admin' ? `<div class="admin-user-actions"><button class="btn-primary" data-id="${user.id}" data-status="approved" type="button">Valider</button><button class="btn-danger" data-id="${user.id}" data-status="rejected" type="button">Refuser</button></div>` : ''}</article>`).join('') || '<p>Aucun compte.</p>';
      list.querySelectorAll('[data-status]').forEach(button => button.onclick = () => updateStatus(button.dataset.id, button.dataset.status));
    } catch (error) {
      if (error.status === 401) return location.replace('./connexion.html?next=admin.html');
      if (error.status === 403) return location.replace('./compte.html');
      list.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
    }
  }
  load();
})();
