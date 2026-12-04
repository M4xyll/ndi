'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('./server');

test('les mots de passe sont salés, hachés et vérifiables', async () => {
  const password = 'Une-Phrase-Secrete-2026';
  const firstHash = await hashPassword(password);
  const secondHash = await hashPassword(password);

  assert.match(firstHash, /^scrypt\$[a-f0-9]+\$[a-f0-9]+$/);
  assert.notEqual(firstHash, secondHash);
  assert.equal(firstHash.includes(password), false);
  assert.equal(await verifyPassword(password, firstHash), true);
  assert.equal(await verifyPassword('mauvais mot de passe', firstHash), false);
});
