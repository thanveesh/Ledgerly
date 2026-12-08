'use strict';

const crypto = require('node:crypto');
const store = require('../database/store');
const mailer = require('../services/mailer');
const { secureCookies, allowedOrigins } = require('../config');
const { send, fail } = require('../utils/http');

const SESSION_MS = 7 * 24 * 3600 * 1000;
const COMMON = ['password', '12345678', '123456789', 'qwerty', 'iloveyou', 'admin123', 'welcome', 'letmein', 'abcd1234'];
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const rand = size => crypto.randomBytes(size).toString('base64url');
const now = () => Date.now();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UNAME = /^[a-z0-9_.]{3,20}$/;
const buckets = new Map();

function limited(key, max, windowMs) {
  const timestamp = now(), entries = (buckets.get(key) || []).filter(entry => timestamp - entry < windowMs);
  if (entries.length >= max) { buckets.set(key, entries); return true; }
  entries.push(timestamp);
  buckets.set(key, entries);
  return false;
}

setInterval(() => {
  const timestamp = now();
  for (const [key, entries] of buckets) if (!entries.some(entry => timestamp - entry < 3600e3)) buckets.delete(key);
  store.purgeExpiredSessions(timestamp).catch(error => console.error('Session cleanup failed:', error.code || error.name || 'unknown error'));
}, 600e3).unref();

const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(cookie => cookie.trim().split('=')).filter(parts => parts[0]).map(([key, ...value]) => [key, value.join('=')]));

function body(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 65536) {
        reject(Object.assign(new Error('Request too large'), { status: 413 }));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch (error) { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

const ipOf = req => req.socket.remoteAddress || 'ip';
const publicUser = user => ({
  id: user.id,
  name: user.name,
  username: user.username,
  email: user.email,
  created: user.created,
  autolock: user.autolock,
  hasPassword: !!user.pw
});

async function hashPw(password) {
  const salt = crypto.randomBytes(16);
  const hash = await new Promise((resolve, reject) => crypto.scrypt(
    password,
    salt,
    64,
    { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 },
    (error, key) => error ? reject(error) : resolve(key)
  ));
  return { salt: salt.toString('base64'), hash: hash.toString('base64') };
}

function checkPw(password, record) {
  return new Promise((resolve, reject) => crypto.scrypt(
    password,
    Buffer.from(record.salt, 'base64'),
    64,
    { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 },
    (error, key) => {
      if (error) return reject(error);
      try { resolve(crypto.timingSafeEqual(key, Buffer.from(record.hash, 'base64'))); }
      catch (compareError) { reject(compareError); }
    }
  ));
}

const DUMMY = { salt: crypto.randomBytes(16).toString('base64'), hash: crypto.randomBytes(64).toString('base64') };

function policy(password, name) {
  const value = String(password || '');
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(rule => rule.test(value)).length;
  const lower = value.toLowerCase();
  const first = String(name || '').trim().split(/\s+/)[0].toLowerCase();
  if (value.length < 8) return 'Use at least 8 characters.';
  if (value.length > 200) return 'That password is too long.';
  if (classes < 3) return 'Mix at least three of: lower case, upper case, numbers, symbols.';
  if (COMMON.some(common => lower.includes(common)) || (first.length >= 3 && lower.includes(first))) return 'That password is too common or contains your name.';
  return '';
}

async function startSession(res, userId) {
  const token = rand(32);
  await store.saveSession(sha(token), { uid: userId, exp: now() + SESSION_MS });
  res.setHeader('Set-Cookie', `ledgerly_sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}${secureCookies ? '; Secure' : ''}`);
}

const endCookie = `ledgerly_sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureCookies ? '; Secure' : ''}`;

async function sessionUser(req) {
  const token = cookies(req).ledgerly_sid;
  if (!token) return null;
  const session = await store.getSession(sha(token));
  if (!session || session.exp < now()) return null;
  return store.getUser(session.uid);
}

const htmlEscape = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]));

const mailBase = (title, lines) => ({
  text: lines.join('\n'),
  html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#2b1612"><h2 style="margin:0 0 12px;color:#6b352a">${htmlEscape(title)}</h2>${lines.map(line => `<p style="margin:0 0 10px;line-height:1.5">${htmlEscape(line)}</p>`).join('')}<p style="color:#7a6153;font-size:12px;margin-top:20px">Ledgerly</p></div>`
});

async function mailAlert(to, name, what) {
  const message = mailBase('Security alert', [
    `Hi ${name || 'there'},`,
    `Your Ledgerly ${what} was just changed and you were signed out of all devices.`,
    'If this was not you, contact support.'
  ]);
  return mailer.send({ to, subject: 'Your Ledgerly password was changed', text: message.text, html: message.html });
}

async function handleApi(req, res, url) {
  const method = req.method, pathname = url.pathname;
  if (method !== 'GET' && method !== 'HEAD') {
    const origin = req.headers.origin;
    if (origin && origin !== 'http://' + req.headers.host && origin !== 'https://' + req.headers.host && !allowedOrigins.includes(origin)) return fail(res, 403, 'Blocked request origin.');
    if (!/application\/json/.test(req.headers['content-type'] || '') && pathname !== '/api/auth/logout') return fail(res, 415, 'Send JSON.');
  }
  const ip = ipOf(req);
  if (limited('all:' + ip, 300, 60e3)) return fail(res, 429, 'Too many requests. Slow down.');
  if (pathname === '/api/health' && method === 'GET') return send(res, 200, { status: 'ok' });

  if (pathname === '/api/auth/register' && method === 'POST') {
    if (limited('reg:' + ip, 10, 3600e3)) return fail(res, 429, 'Too many sign-ups from this network. Try later.');
    const input = await body(req), name = String(input.name || '').trim().replace(/\s+/g, ' '), username = String(input.username || '').trim().toLowerCase(), email = String(input.email || '').trim().toLowerCase();
    if (name.length < 2 || name.length > 40) return fail(res, 400, 'Enter your full name.');
    if (!UNAME.test(username)) return fail(res, 400, 'Username: 3–20 letters, numbers, dots or underscores.');
    if (!EMAIL.test(email)) return fail(res, 400, 'Enter a valid email address.');
    const invalidPassword = policy(input.password, name);
    if (invalidPassword) return fail(res, 400, invalidPassword);
    if (await store.findUser(username) || await store.findUser(email)) return fail(res, 409, 'That username or email is already in use.');
    const id = rand(9), user = { id, name, username, email, created: now(), autolock: 5, fails: 0, lockUntil: 0, pw: await hashPw(input.password) };
    try { await store.createUser(user); }
    catch (error) { if (error.code === 11000 || error.code === '23505') return fail(res, 409, 'That username or email is already in use.'); throw error; }
    await startSession(res, id);
    return send(res, 201, { user: publicUser(user) });
  }
  if (pathname === '/api/auth/login' && method === 'POST') {
    if (limited('login:' + ip, 30, 600e3)) return fail(res, 429, 'Too many attempts from this network. Try again later.');
    const input = await body(req), user = await store.findUser(input.identifier), password = String(input.password || '');
    if (user && user.lockUntil > now()) return fail(res, 429, 'Too many attempts. Try again in ' + Math.ceil((user.lockUntil - now()) / 1000) + ' seconds.', { retryAfter: Math.ceil((user.lockUntil - now()) / 1000) });
    const valid = await checkPw(password, user && user.pw ? user.pw : DUMMY).catch(() => false);
    if (!user || !user.pw || !valid) {
      if (user) {
        user.fails = (user.fails || 0) + 1;
        if (user.fails >= 5) user.lockUntil = now() + Math.min(30 * 2 ** (user.fails - 5), 900) * 1000;
        await store.updateUser(user);
      }
      return fail(res, 401, 'Incorrect username/email or password.', user && user.fails < 5 ? { attemptsLeft: 5 - user.fails } : {});
    }
    user.fails = 0;
    user.lockUntil = 0;
    await store.updateUser(user);
    await startSession(res, user.id);
    return send(res, 200, { user: publicUser(user) });
  }
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const token = cookies(req).ledgerly_sid;
    if (token) await store.deleteSession(sha(token));
    return send(res, 200, { ok: true }, { 'Set-Cookie': endCookie });
  }

  const user = await sessionUser(req);
  if (pathname === '/api/auth/me' && method === 'GET') return user ? send(res, 200, { user: publicUser(user) }) : fail(res, 401, 'Not signed in.');
  if (!user) return fail(res, 401, 'Not signed in.');

  if (pathname === '/api/auth/profile' && method === 'POST') {
    const input = await body(req), next = {};
    if (input.name !== undefined) {
      const name = String(input.name).trim().replace(/\s+/g, ' ');
      if (name.length < 2 || name.length > 40) return fail(res, 400, 'Enter your full name.');
      next.name = name;
    }
    if (input.username !== undefined) {
      const username = String(input.username).trim().toLowerCase();
      if (!UNAME.test(username)) return fail(res, 400, 'Username: 3–20 letters, numbers, dots or underscores.');
      const existing = await store.findUser(username);
      if (existing && existing.id !== user.id) return fail(res, 409, 'That username is already in use.');
      next.username = username;
    }
    if (input.email !== undefined) {
      const email = String(input.email).trim().toLowerCase();
      if (!EMAIL.test(email)) return fail(res, 400, 'Enter a valid email address.');
      const existing = await store.findUser(email);
      if (existing && existing.id !== user.id) return fail(res, 409, 'That email is already in use.');
      next.email = email;
    }
    if (input.autolock !== undefined) {
      if (![0, 1, 5, 15, 30].includes(+input.autolock)) return fail(res, 400, 'Invalid auto-lock value.');
      next.autolock = +input.autolock;
    }
    Object.assign(user, next);
    try { await store.updateUser(user); }
    catch (error) { if (error.code === 11000 || error.code === '23505') return fail(res, 409, 'That username or email is already in use.'); throw error; }
    return send(res, 200, { user: publicUser(user) });
  }
  if (pathname === '/api/auth/password' && method === 'POST') {
    if (limited('pw:' + user.id, 10, 3600e3)) return fail(res, 429, 'Too many attempts. Try again later.');
    const input = await body(req);
    if (user.pw && !(await checkPw(String(input.current || ''), user.pw))) return fail(res, 400, 'Current password is incorrect.');
    const invalidPassword = policy(input.next, user.name);
    if (invalidPassword) return fail(res, 400, invalidPassword);
    if (user.pw && String(input.next) === String(input.current)) return fail(res, 400, 'Choose a password you are not using now.');
    user.pw = await hashPw(String(input.next));
    const keep = sha(cookies(req).ledgerly_sid || '');
    await store.updateUser(user);
    await store.revokeSessions(user.id, keep);
    mailAlert(user.email, user.name, 'password').catch(error => console.error('Mail error:', error.message));
    return send(res, 200, { ok: true });
  }

  if (pathname === '/api/data' && method === 'GET') {
    const docs = await store.getDocuments(user.id);
    return send(res, 200, { docs: Object.entries(docs).map(([id, data]) => ({ id, data })) });
  }
  const match = pathname.match(/^\/api\/data\/([A-Za-z0-9_-]{1,64})$/);
  if (match) {
    const id = match[1];
    if (method === 'GET') return send(res, 200, await store.getDocument(user.id, id));
    if (method === 'PUT') {
      const input = await body(req);
      if (!input || typeof input !== 'object' || Array.isArray(input)) return fail(res, 400, 'Body must be a JSON object.');
      const docs = await store.getDocuments(user.id);
      if (!Object.prototype.hasOwnProperty.call(docs, id) && Object.keys(docs).length >= 20000) return fail(res, 413, 'Storage limit reached.');
      await store.setDocument(user.id, id, input);
      return send(res, 200, { ok: true });
    }
    if (method === 'DELETE') {
      await store.deleteDocument(user.id, id);
      return send(res, 200, { ok: true });
    }
  }
  return fail(res, 404, 'Not found.');
}

module.exports = { handleApi };
