'use strict';

const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs/promises');
const crypto = require('node:crypto');
const { promisify } = require('node:util');

const scrypt = promisify(crypto.scrypt);
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const SITE_ROOT = path.resolve(__dirname, '..', 'site');
const CASINO_V2_FILE = path.resolve(__dirname, '..', 'LG', 'Casino', 'v2', 'casino2.html');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
const QUESTIONNAIRE_ANSWERS = [2, 2, 0, 1, 0, 2, 1, 0, 1];
const BUTTON_GAME_COUNT = 180;
const sessions = new Map();
const attempts = new Map();
let writeQueue = Promise.resolve();

const mimeTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
};

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    points: Number(user.points) || 0,
    createdAt: user.createdAt,
    role: user.role === 'admin' ? 'admin' : 'user',
    status: user.status || 'approved'
  };
}

function questionnaireProgress(user) {
  const progress = user.gameProgress?.questionnaire || {};
  return {
    solved: Array.isArray(progress.solved) ? progress.solved : [],
    attempts: progress.attempts && typeof progress.attempts === 'object' ? progress.attempts : {}
  };
}

function casinoDeck() {
  const cards = [];
  for (const suit of ['♠', '♥', '♦', '♣']) for (let rank = 2; rank <= 14; rank++) cards.push({ rank, suit });
  for (let index = cards.length - 1; index > 0; index--) {
    const other = crypto.randomInt(index + 1);
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
  return cards;
}

function blackjackTotal(cards) {
  let total = 0, aces = 0;
  for (const { rank } of cards) {
    if (rank === 14) { total += 11; aces += 1; }
    else total += Math.min(rank, 10);
  }
  while (total > 21 && aces > 0) { total -= 10; aces -= 1; }
  return total;
}

function compareScores(first, second) {
  for (let index = 0; index < Math.max(first.length, second.length); index++) {
    const difference = (first[index] ?? 0) - (second[index] ?? 0);
    if (difference) return difference;
  }
  return 0;
}

function scoreFive(cards) {
  const values = cards.map(card => card.rank).sort((a, b) => b - a);
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  const groups = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const ranks = groups.map(group => group[0]);
  const first = groups[0][1], second = groups[1]?.[1] || 0;
  const straight = counts.size !== 5 ? 0 : values[0] - values[4] === 4 ? values[0] : values.join(',') === '14,5,4,3,2' ? 5 : 0;
  const flush = cards.every(card => card.suit === cards[0].suit);
  if (flush && straight) return [8, straight];
  if (first === 4) return [7, ...ranks];
  if (first === 3 && second === 2) return [6, ...ranks];
  if (flush) return [5, ...values];
  if (straight) return [4, straight];
  if (first === 3) return [3, ...ranks];
  if (first === 2 && second === 2) return [2, ...ranks];
  if (first === 2) return [1, ...ranks];
  return [0, ...values];
}

function bestPokerHand(sevenCards) {
  let best = [-1];
  for (let first = 0; first < 6; first++) for (let second = first + 1; second < 7; second++) {
    const score = scoreFive(sevenCards.filter((_, index) => index !== first && index !== second));
    if (compareScores(score, best) > 0) best = score;
  }
  return best;
}

function casinoBet(user, rawBet, { even = false } = {}) {
  const bet = Number(rawBet);
  user.points = Number(user.points) || 0;
  if (!Number.isInteger(bet) || bet < 1 || bet > 1_000_000) throw Object.assign(new Error('Entre une mise entière entre 1 et 1 000 000 coins.'), { status: 400 });
  if (even && bet % 2 !== 0) throw Object.assign(new Error('La mise du blackjack doit être paire.'), { status: 400 });
  if (bet > user.points) throw Object.assign(new Error('Solde insuffisant.'), { status: 409 });
  user.points -= bet;
  return bet;
}

function casinoPayment(user, bet, payout) {
  user.points += payout;
  return { bet, payout, net: payout - bet, points: user.points };
}

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try { await fs.access(USERS_FILE); }
  catch { await fs.writeFile(USERS_FILE, '[]\n', { encoding: 'utf8', mode: 0o600 }); }
}

async function readUsers() {
  await ensureStore();
  try {
    const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('Le fichier des utilisateurs est invalide.');
    throw error;
  }
}

function updateUsers(mutator) {
  const operation = writeQueue.then(async () => {
    const users = await readUsers();
    const result = await mutator(users);
    const temporaryFile = `${USERS_FILE}.${process.pid}.tmp`;
    await fs.writeFile(temporaryFile, `${JSON.stringify(users, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
    await fs.rename(temporaryFile, USERS_FILE);
    return result;
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
  const [algorithm, saltHex, hashHex] = String(storedHash).split('$');
  if (algorithm !== 'scrypt' || !saltHex || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, 'hex');
    const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch { return false; }
}

function normalize(value) { return String(value || '').trim().normalize('NFKC').toLowerCase(); }
function validUsername(value) { return /^[\p{L}\p{N}_.-]{3,30}$/u.test(value); }
function validEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254; }
function validPassword(value) { return typeof value === 'string' && value.length >= 12 && value.length <= 128; }

function parseCookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map(part => {
    const index = part.indexOf('=');
    return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1))];
  }));
}

function getSession(req) {
  const token = parseCookies(req).museum_session;
  const session = token && sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) { sessions.delete(token); return null; }
  session.expiresAt = Date.now() + SESSION_TTL;
  return { token, ...session };
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `museum_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL / 1000}${secure}`);
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'museum_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
}

function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(token, { userId, expiresAt: Date.now() + SESSION_TTL });
  setSessionCookie(res, token);
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 16_384) throw Object.assign(new Error('Requête trop volumineuse.'), { status: 413 });
  }
  try { return JSON.parse(raw || '{}'); }
  catch { throw Object.assign(new Error('Corps JSON invalide.'), { status: 400 }); }
}

function checkOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; }
  catch { return false; }
}

function allowAttempt(req, key) {
  const id = `${req.socket.remoteAddress}:${key}`;
  const now = Date.now();
  const recent = (attempts.get(id) || []).filter(time => now - time < 15 * 60 * 1000);
  if (recent.length >= 10) return false;
  recent.push(now); attempts.set(id, recent); return true;
}

async function requireUser(req, res) {
  const session = getSession(req);
  if (!session) { sendJson(res, 401, { error: 'Vous devez être connecté.' }); return null; }
  const user = (await readUsers()).find(item => item.id === session.userId);
  if (!user) { sessions.delete(session.token); clearSessionCookie(res); sendJson(res, 401, { error: 'Session invalide.' }); return null; }
  return { user, session };
}

async function requireAdmin(req, res) {
  const auth = await requireUser(req, res);
  if (!auth) return null;
  if (auth.user.role !== 'admin') { sendJson(res, 403, { error: 'Accès réservé aux administrateurs.' }); return null; }
  return auth;
}

async function handleApi(req, res, pathname) {
  if (req.method !== 'GET' && !checkOrigin(req)) return sendJson(res, 403, { error: 'Origine de la requête refusée.' });

  if (pathname === '/api/auth/signup' && req.method === 'POST') {
    if (!allowAttempt(req, 'signup')) return sendJson(res, 429, { error: 'Trop de tentatives. Réessayez plus tard.' });
    const body = await readBody(req);
    const username = String(body.username || '').trim().normalize('NFKC');
    const email = normalize(body.email);
    if (!validUsername(username)) return sendJson(res, 400, { error: 'Le nom doit contenir 3 à 30 lettres, chiffres, points, tirets ou underscores.' });
    if (!validEmail(email)) return sendJson(res, 400, { error: 'Adresse e-mail invalide.' });
    if (!validPassword(body.password)) return sendJson(res, 400, { error: 'Le mot de passe doit contenir entre 12 et 128 caractères.' });
    const passwordHash = await hashPassword(body.password);
    try {
      const user = await updateUsers(users => {
        if (users.some(item => normalize(item.username) === normalize(username))) throw Object.assign(new Error('Ce nom d’utilisateur est déjà utilisé.'), { status: 409 });
        if (users.some(item => normalize(item.email) === email)) throw Object.assign(new Error('Cette adresse e-mail est déjà utilisée.'), { status: 409 });
        const created = {
          id: crypto.randomUUID(), username, email, passwordHash,
          points: 0, role: 'user', status: 'pending',
          gameProgress: { questionnaire: { solved: [], attempts: {} } },
          createdAt: new Date().toISOString()
        };
        users.push(created); return created;
      });
      return sendJson(res, 202, { message: 'Compte créé. Un administrateur doit maintenant le valider avant votre première connexion.', pending: true, user: publicUser(user) });
    } catch (error) {
      if (error.status) return sendJson(res, error.status, { error: error.message });
      throw error;
    }
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    if (!allowAttempt(req, 'login')) return sendJson(res, 429, { error: 'Trop de tentatives. Réessayez plus tard.' });
    const body = await readBody(req);
    const identifier = normalize(body.identifier);
    const user = (await readUsers()).find(item => normalize(item.username) === identifier || normalize(item.email) === identifier);
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) return sendJson(res, 401, { error: 'Identifiants incorrects.' });
    if ((user.status || 'approved') === 'pending') return sendJson(res, 403, { error: 'Votre compte attend encore la validation d’un administrateur.' });
    if (user.status === 'rejected') return sendJson(res, 403, { error: 'Votre demande de compte a été refusée.' });
    createSession(res, user.id);
    return sendJson(res, 200, { message: 'Connexion réussie.', user: publicUser(user) });
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    const session = getSession(req);
    if (session) sessions.delete(session.token);
    clearSessionCookie(res);
    return sendJson(res, 200, { message: 'Déconnexion réussie.' });
  }

  if (pathname === '/api/account' && req.method === 'GET') {
    const auth = await requireUser(req, res);
    if (auth) return sendJson(res, 200, { user: publicUser(auth.user) });
    return;
  }

  if (pathname === '/api/admin/users' && req.method === 'GET') {
    const auth = await requireAdmin(req, res); if (!auth) return;
    const users = (await readUsers()).map(publicUser).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return sendJson(res, 200, { users });
  }

  const adminStatusMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/status$/);
  if (adminStatusMatch && req.method === 'PUT') {
    const auth = await requireAdmin(req, res); if (!auth) return;
    const body = await readBody(req);
    if (!['approved', 'rejected'].includes(body.status)) return sendJson(res, 400, { error: 'Statut invalide.' });
    try {
      const user = await updateUsers(users => {
        const found = users.find(item => item.id === decodeURIComponent(adminStatusMatch[1]));
        if (!found) throw Object.assign(new Error('Compte introuvable.'), { status: 404 });
        if (found.role === 'admin') throw Object.assign(new Error('Le statut d’un administrateur ne peut pas être modifié ici.'), { status: 400 });
        found.status = body.status;
        found.reviewedAt = new Date().toISOString();
        found.reviewedBy = auth.user.id;
        return found;
      });
      return sendJson(res, 200, { message: body.status === 'approved' ? 'Compte validé.' : 'Compte refusé.', user: publicUser(user) });
    } catch (error) {
      if (error.status) return sendJson(res, error.status, { error: error.message });
      throw error;
    }
  }

  if (pathname === '/api/games/questionnaire' && req.method === 'GET') {
    const auth = await requireUser(req, res); if (!auth) return;
    const progress = questionnaireProgress(auth.user);
    return sendJson(res, 200, {
      solved: progress.solved,
      points: Number(auth.user.points) || 0,
      maximumPoints: QUESTIONNAIRE_ANSWERS.length * 10
    });
  }

  if (pathname === '/api/games/questionnaire/answer' && req.method === 'POST') {
    const auth = await requireUser(req, res); if (!auth) return;
    const body = await readBody(req);
    const questionIndex = Number(body.questionIndex);
    const answerIndex = Number(body.answerIndex);
    if (!Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex >= QUESTIONNAIRE_ANSWERS.length || !Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 2) {
      return sendJson(res, 400, { error: 'Réponse invalide.' });
    }

    const result = await updateUsers(users => {
      const user = users.find(item => item.id === auth.user.id);
      if (!user) throw Object.assign(new Error('Compte introuvable.'), { status: 404 });
      user.points = Number(user.points) || 0;
      user.gameProgress ||= {};
      user.gameProgress.questionnaire ||= { solved: [], attempts: {} };
      const progress = user.gameProgress.questionnaire;
      if (!Array.isArray(progress.solved)) progress.solved = [];
      if (!progress.attempts || typeof progress.attempts !== 'object') progress.attempts = {};

      if (progress.solved.includes(questionIndex)) {
        return { correct: true, alreadySolved: true, awardedPoints: 0, points: user.points, solved: progress.solved };
      }
      if (answerIndex !== QUESTIONNAIRE_ANSWERS[questionIndex]) {
        progress.attempts[questionIndex] = (Number(progress.attempts[questionIndex]) || 0) + 1;
        return { correct: false, awardedPoints: 0, points: user.points, solved: progress.solved };
      }

      const awardedPoints = Math.max(0, 10 - 5 * (Number(progress.attempts[questionIndex]) || 0));
      progress.solved.push(questionIndex);
      progress.solved.sort((a, b) => a - b);
      user.points += awardedPoints;
      return { correct: true, alreadySolved: false, awardedPoints, points: user.points, solved: progress.solved };
    });
    return sendJson(res, 200, result);
  }

  if (pathname === '/api/games/buttons' && req.method === 'GET') {
    const auth = await requireUser(req, res); if (!auth) return;
    const result = await updateUsers(users => {
      const user = users.find(item => item.id === auth.user.id);
      if (!user) throw Object.assign(new Error('Compte introuvable.'), { status: 404 });
      user.gameProgress ||= {};
      user.gameProgress.buttonGame ||= {
        targetIndex: crypto.randomInt(BUTTON_GAME_COUNT),
        wrongClicks: 0,
        completed: false
      };
      const game = user.gameProgress.buttonGame;
      return {
        targetIndex: game.completed ? null : game.targetIndex,
        wrongClicks: Number(game.wrongClicks) || 0,
        potentialPoints: 50 - 10 * (Number(game.wrongClicks) || 0),
        completed: Boolean(game.completed),
        points: Number(user.points) || 0
      };
    });
    return sendJson(res, 200, result);
  }

  if (pathname === '/api/games/buttons/click' && req.method === 'POST') {
    const auth = await requireUser(req, res); if (!auth) return;
    const body = await readBody(req);
    const buttonIndex = Number(body.buttonIndex);
    if (!Number.isInteger(buttonIndex) || buttonIndex < 0 || buttonIndex >= BUTTON_GAME_COUNT) {
      return sendJson(res, 400, { error: 'Bouton invalide.' });
    }
    const result = await updateUsers(users => {
      const user = users.find(item => item.id === auth.user.id);
      if (!user) throw Object.assign(new Error('Compte introuvable.'), { status: 404 });
      const game = user.gameProgress?.buttonGame;
      if (!game) throw Object.assign(new Error('La partie doit être initialisée.'), { status: 409 });
      if (game.completed) throw Object.assign(new Error('Cette mission a déjà été validée.'), { status: 409 });

      user.points = Number(user.points) || 0;
      game.wrongClicks = Number(game.wrongClicks) || 0;
      if (buttonIndex !== game.targetIndex) {
        game.wrongClicks += 1;
        return {
          correct: false,
          wrongClicks: game.wrongClicks,
          potentialPoints: 50 - 10 * game.wrongClicks,
          points: user.points
        };
      }

      const awardedPoints = 50 - 10 * game.wrongClicks;
      user.points += awardedPoints;
      game.completed = true;
      game.awardedPoints = awardedPoints;
      game.completedAt = new Date().toISOString();
      return {
        correct: true,
        wrongClicks: game.wrongClicks,
        awardedPoints,
        points: user.points
      };
    });
    return sendJson(res, 200, result);
  }

  if (pathname === '/api/games/casino' && req.method === 'GET') {
    const auth = await requireUser(req, res); if (!auth) return;
    const casino = auth.user.gameProgress?.casino || {};
    return sendJson(res, 200, {
      points: Number(auth.user.points) || 0,
      blackjack: casino.blackjack ? {
        game: 'blackjack', finished: false,
        player: casino.blackjack.player,
        dealer: [casino.blackjack.dealer[0], null]
      } : null,
      poker: casino.poker ? {
        game: 'poker', finished: false, stage: casino.poker.table.length,
        player: casino.poker.player,
        dealer: [null, null], table: casino.poker.table
      } : null
    });
  }

  if (pathname === '/api/games/casino/play' && req.method === 'POST') {
    const auth = await requireUser(req, res); if (!auth) return;
    const body = await readBody(req);
    const result = await updateUsers(users => {
      const user = users.find(item => item.id === auth.user.id);
      if (!user) throw Object.assign(new Error('Compte introuvable.'), { status: 404 });
      user.gameProgress ||= {};
      user.gameProgress.casino ||= {};
      const casino = user.gameProgress.casino;

      if (body.game === 'resonance') {
        const symbols = ['☀️', '🌙', '☄️'];
        if (!symbols.includes(body.symbol) || !['Stable', 'Surcharge'].includes(body.mode)) throw Object.assign(new Error('Paramètres de résonance invalides.'), { status: 400 });
        const bet = casinoBet(user, 10);
        const draw = Array.from({ length: 3 }, () => symbols[crypto.randomInt(symbols.length)]);
        const matches = draw.filter(symbol => symbol === body.symbol).length;
        const payouts = body.mode === 'Stable' ? [0, 10, 15, 50] : [0, 0, 30, 80];
        return { game: body.game, draw, matches, ...casinoPayment(user, bet, payouts[matches]) };
      }

      if (body.game === 'roulette') {
        const choices = ['rouge', 'noir', 'pair', 'impair', 'numero'];
        if (!choices.includes(body.choice)) throw Object.assign(new Error('Pari de roulette invalide.'), { status: 400 });
        const selectedNumber = Number(body.number);
        if (body.choice === 'numero' && (!Number.isInteger(selectedNumber) || selectedNumber < 0 || selectedNumber > 36)) throw Object.assign(new Error('Choisis un numéro entier entre 0 et 36.'), { status: 400 });
        const bet = casinoBet(user, body.bet);
        const reds = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
        const number = crypto.randomInt(37);
        const color = number === 0 ? 'vert' : reds.has(number) ? 'rouge' : 'noir';
        const won = body.choice === 'numero' ? number === selectedNumber : number !== 0 && (body.choice === color || body.choice === (number % 2 === 0 ? 'pair' : 'impair'));
        return { game: body.game, number, color, won, ...casinoPayment(user, bet, won ? bet * (body.choice === 'numero' ? 36 : 2) : 0) };
      }

      if (body.game === 'slots') {
        const bet = casinoBet(user, body.bet);
        const symbols = ['🪐', '🌙', '☄️', '🛰️', '⭐'];
        const draw = Array.from({ length: 3 }, () => symbols[crypto.randomInt(symbols.length)]);
        const distinct = new Set(draw).size;
        return { game: body.game, draw, distinct, ...casinoPayment(user, bet, distinct === 1 ? bet * 10 : distinct === 2 ? bet : 0) };
      }

      if (body.game === 'blackjack' && body.action === 'start') {
        if (casino.blackjack) throw Object.assign(new Error('Une partie de blackjack est déjà en cours.'), { status: 409 });
        const bet = casinoBet(user, body.bet, { even: true });
        const deck = casinoDeck();
        const game = { deck, bet, player: [deck.pop(), deck.pop()], dealer: [deck.pop(), deck.pop()] };
        const playerTotal = blackjackTotal(game.player), dealerTotal = blackjackTotal(game.dealer);
        if (playerTotal === 21 || dealerTotal === 21) {
          const payout = playerTotal === 21 && dealerTotal === 21 ? bet : playerTotal === 21 ? bet * 2.5 : 0;
          return { game: body.game, finished: true, outcome: playerTotal === dealerTotal ? 'push' : playerTotal === 21 ? 'blackjack' : 'dealer-blackjack', player: game.player, dealer: game.dealer, ...casinoPayment(user, bet, payout) };
        }
        casino.blackjack = game;
        return { game: body.game, finished: false, player: game.player, dealer: [game.dealer[0], null], points: user.points };
      }

      if (body.game === 'blackjack' && ['hit', 'stand'].includes(body.action)) {
        const game = casino.blackjack;
        if (!game) throw Object.assign(new Error('Aucune partie de blackjack en cours.'), { status: 409 });
        if (body.action === 'hit') game.player.push(game.deck.pop());
        const playerTotal = blackjackTotal(game.player);
        if (body.action === 'hit' && playerTotal < 21) return { game: body.game, finished: false, player: game.player, dealer: [game.dealer[0], null], points: user.points };
        if (playerTotal <= 21) while (blackjackTotal(game.dealer) < 17) game.dealer.push(game.deck.pop());
        const dealerTotal = blackjackTotal(game.dealer);
        const payout = playerTotal > 21 ? 0 : dealerTotal > 21 || playerTotal > dealerTotal ? game.bet * 2 : playerTotal === dealerTotal ? game.bet : 0;
        const outcome = playerTotal > 21 ? 'bust' : dealerTotal > 21 || playerTotal > dealerTotal ? 'win' : playerTotal === dealerTotal ? 'push' : 'lose';
        delete casino.blackjack;
        return { game: body.game, finished: true, outcome, player: game.player, dealer: game.dealer, ...casinoPayment(user, game.bet, payout) };
      }

      if (body.game === 'poker' && body.action === 'start') {
        if (casino.poker) throw Object.assign(new Error('Une partie de poker est déjà en cours.'), { status: 409 });
        const bet = casinoBet(user, body.bet);
        const deck = casinoDeck();
        casino.poker = { deck, bet, player: [deck.pop(), deck.pop()], dealer: [deck.pop(), deck.pop()], table: [] };
        return { game: body.game, finished: false, stage: 0, player: casino.poker.player, dealer: [null, null], table: [], points: user.points };
      }

      if (body.game === 'poker' && ['reveal', 'fold'].includes(body.action)) {
        const game = casino.poker;
        if (!game) throw Object.assign(new Error('Aucune partie de poker en cours.'), { status: 409 });
        if (body.action === 'fold') {
          delete casino.poker;
          return { game: body.game, finished: true, outcome: 'fold', player: game.player, dealer: [null, null], table: game.table, ...casinoPayment(user, game.bet, 0) };
        }
        if (game.table.length < 5) {
          game.deck.pop();
          const count = game.table.length === 0 ? 3 : 1;
          for (let index = 0; index < count; index++) game.table.push(game.deck.pop());
          return { game: body.game, finished: false, stage: game.table.length, player: game.player, dealer: [null, null], table: game.table, points: user.points };
        }
        const playerScore = bestPokerHand([...game.player, ...game.table]);
        const dealerScore = bestPokerHand([...game.dealer, ...game.table]);
        const comparison = compareScores(playerScore, dealerScore);
        const payout = comparison > 0 ? game.bet * 2 : comparison === 0 ? game.bet : 0;
        delete casino.poker;
        return { game: body.game, finished: true, outcome: comparison > 0 ? 'win' : comparison < 0 ? 'lose' : 'push', player: game.player, dealer: game.dealer, table: game.table, playerScore, dealerScore, ...casinoPayment(user, game.bet, payout) };
      }

      throw Object.assign(new Error('Jeu ou action de casino invalide.'), { status: 400 });
    });
    return sendJson(res, 200, result);
  }

  if (pathname === '/api/account/password' && req.method === 'PUT') {
    const auth = await requireUser(req, res); if (!auth) return;
    const body = await readBody(req);
    if (!(await verifyPassword(body.currentPassword, auth.user.passwordHash))) return sendJson(res, 401, { error: 'Mot de passe actuel incorrect.' });
    if (!validPassword(body.newPassword)) return sendJson(res, 400, { error: 'Le nouveau mot de passe doit contenir entre 12 et 128 caractères.' });
    if (body.currentPassword === body.newPassword) return sendJson(res, 400, { error: 'Choisissez un mot de passe différent.' });
    const passwordHash = await hashPassword(body.newPassword);
    await updateUsers(users => { const user = users.find(item => item.id === auth.user.id); if (user) user.passwordHash = passwordHash; });
    for (const [token, session] of sessions) if (session.userId === auth.user.id && token !== auth.session.token) sessions.delete(token);
    return sendJson(res, 200, { message: 'Mot de passe modifié.' });
  }

  if (pathname === '/api/account' && req.method === 'DELETE') {
    const auth = await requireUser(req, res); if (!auth) return;
    const body = await readBody(req);
    if (!(await verifyPassword(body.password, auth.user.passwordHash))) return sendJson(res, 401, { error: 'Mot de passe incorrect.' });
    if (auth.user.role === 'admin') return sendJson(res, 400, { error: 'Un compte administrateur ne peut pas être supprimé depuis cette page.' });
    await updateUsers(users => { const index = users.findIndex(item => item.id === auth.user.id); if (index >= 0) users.splice(index, 1); });
    for (const [token, session] of sessions) if (session.userId === auth.user.id) sessions.delete(token);
    clearSessionCookie(res);
    return sendJson(res, 200, { message: 'Compte supprimé.' });
  }

  return sendJson(res, 404, { error: 'Route API introuvable.' });
}

async function serveStatic(req, res, pathname) {
  if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { error: 'Méthode non autorisée.' });
  if (pathname === '/casino2.html') {
    const content = await fs.readFile(CASINO_V2_FILE);
    res.writeHead(200, { 'Content-Type': mimeTypes['.html'], 'Cache-Control': 'no-cache' });
    return req.method === 'HEAD' ? res.end() : res.end(content);
  }
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { res.writeHead(400); return res.end('Adresse invalide'); }
  if (decoded.startsWith('/backend')) { res.writeHead(404); return res.end('Introuvable'); }
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const filePath = path.resolve(SITE_ROOT, relative);
  if (filePath !== SITE_ROOT && !filePath.startsWith(`${SITE_ROOT}${path.sep}`)) { res.writeHead(403); return res.end('Accès refusé'); }
  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) throw Object.assign(new Error(), { code: 'ENOENT' });
    const content = await fs.readFile(filePath);
    res.writeHead(200, { 'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    res.end(content);
  } catch (error) {
    if (error.code === 'ENOENT') { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Page introuvable'); }
    throw error;
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  try {
    const pathname = new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname;
    if (pathname.startsWith('/api/')) await handleApi(req, res, pathname);
    else await serveStatic(req, res, pathname);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) sendJson(res, error.status || 500, { error: error.status ? error.message : 'Erreur interne du serveur.' });
    else res.end();
  }
});

if (require.main === module) server.listen(PORT, HOST, () => console.log(`Musée disponible sur http://${HOST}:${PORT}`));

module.exports = { server, hashPassword, verifyPassword };
