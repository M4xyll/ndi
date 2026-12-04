'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { hashPassword } = require('./server');

const usersFile = process.env.USERS_FILE || path.join(__dirname, 'data', 'users.json');
const demos = [
  { username: 'admin_demo', email: 'admin.demo@ndi.test', password: 'Admin-NDI-2026!', role: 'admin' },
  { username: 'visiteur_demo', email: 'visiteur.demo@ndi.test', password: 'Visiteur-NDI-2026!', role: 'user' }
];

(async () => {
  let users = [];
  try { users = JSON.parse(await fs.readFile(usersFile, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  for (const demo of demos) {
    let user = users.find(item => item.username === demo.username);
    if (!user) {
      user = { id: crypto.randomUUID(), username: demo.username, email: demo.email, points: 100, gameProgress: { questionnaire: { solved: [], attempts: {} } }, createdAt: new Date().toISOString() };
      users.push(user);
    }
    Object.assign(user, { email: demo.email, passwordHash: await hashPassword(demo.password), role: demo.role, status: 'approved' });
  }
  await fs.mkdir(path.dirname(usersFile), { recursive: true });
  await fs.writeFile(usersFile, `${JSON.stringify(users, null, 2)}\n`, { mode: 0o600 });
  console.log('Comptes de démonstration prêts.');
})().catch(error => { console.error(error); process.exitCode = 1; });
