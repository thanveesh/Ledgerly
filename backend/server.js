'use strict';
/*
  Ledgerly backend (Node 20+, install dependencies from the project root).
    node server.js        then open http://localhost:3000

  What it does
    - Accounts: register, login, logout, profile, change password (scrypt hashing, lockout, HttpOnly session cookie)
    - Per-user data: transactions and settings (PUT/GET/DELETE /api/data)
    - Serves the frontend directory so the app and API share an origin
*/
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const store = require('./store');
const mailer = require('./mailer');

const PORT = +process.env.PORT || 3000;
const ROOT = path.resolve(process.env.STATIC_DIR || path.join(__dirname, '..', 'frontend'));
const SECURE = process.env.COOKIE_SECURE === '1' || process.env.NODE_ENV === 'production';
const ORIGINS = (process.env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
const SESSION_MS = 7 * 24 * 3600 * 1000;
const COMMON = ['password', '12345678', '123456789', 'qwerty', 'iloveyou', 'admin123', 'welcome', 'letmein', 'abcd1234'];
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const rand = n => crypto.randomBytes(n).toString('base64url');
const now = () => Date.now();
let initialization;
function initialize() {
  if (!initialization) initialization = store.init().catch(e => { initialization = null; throw e; });
  return initialization;
}

/* ---------- password hashing (scrypt) ---------- */
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (e, k) => e ? rej(e) : res(k)));
async function hashPw(pw) { const salt = crypto.randomBytes(16); return { salt: salt.toString('base64'), hash: (await scrypt(pw, salt)).toString('base64') }; }
async function checkPw(pw, rec) { return crypto.timingSafeEqual(await scrypt(pw, Buffer.from(rec.salt, 'base64')), Buffer.from(rec.hash, 'base64')); }
const DUMMY = { salt: crypto.randomBytes(16).toString('base64'), hash: crypto.randomBytes(64).toString('base64') };
function policy(pw, name) {
  const p = String(pw || '');
  const cls = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(p)).length, low = p.toLowerCase();
  const first = String(name || '').trim().split(/\s+/)[0].toLowerCase();
  if (p.length < 8) return 'Use at least 8 characters.';
  if (p.length > 200) return 'That password is too long.';
  if (cls < 3) return 'Mix at least three of: lower case, upper case, numbers, symbols.';
  if (COMMON.some(c => low.includes(c)) || (first.length >= 3 && low.includes(first))) return 'That password is too common or contains your name.';
  return '';
}

/* ---------- small helpers ---------- */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, UNAME = /^[a-z0-9_.]{3,20}$/;
const buckets = new Map();
function limited(key, max, windowMs) {
  const t = now(), arr = (buckets.get(key) || []).filter(x => t - x < windowMs);
  if (arr.length >= max) { buckets.set(key, arr); return true; }
  arr.push(t); buckets.set(key, arr); return false;
}
setInterval(() => {
  const t = now();
  for (const [k, v] of buckets) if (!v.some(x => t - x < 3600e3)) buckets.delete(k);
  store.purgeExpiredSessions(t).catch(e => console.error('Session cleanup failed:', e.code || e.name || 'unknown error'));
}, 600e3).unref();
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(a => a[0]).map(([k, ...v]) => [k, v.join('=')]));
function send(res, status, obj, extra) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }, extra || {}));
  res.end(JSON.stringify(obj));
}
const fail = (res, status, error, extra) => send(res, status, Object.assign({ error }, extra || {}));
function body(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 65536) { reject(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); } });
    req.on('error', reject);
  });
}
const ipOf = req => req.socket.remoteAddress || 'ip';
const publicUser = u => ({ id: u.id, name: u.name, username: u.username, email: u.email, created: u.created, autolock: u.autolock, hasPassword: !!u.pw });
/* ---------- sessions ---------- */
async function startSession(res, uid) {
  const token = rand(32);
  await store.saveSession(sha(token), { uid, exp: now() + SESSION_MS });
  res.setHeader('Set-Cookie', `ledgerly_sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}${SECURE ? '; Secure' : ''}`);
}
const endCookie = `ledgerly_sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${SECURE ? '; Secure' : ''}`;
async function sessionUser(req) {
  const t = cookies(req).ledgerly_sid; if (!t) return null;
  const s = await store.getSession(sha(t)); if (!s || s.exp < now()) return null;
  return store.getUser(s.uid);
}

/* ---------- password-change email notification ---------- */
const htmlEscape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mailBase = (title, lines) => ({
  text: lines.join('\n'),
  html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#2b1612"><h2 style="margin:0 0 12px;color:#6b352a">${htmlEscape(title)}</h2>${lines.map(l => `<p style="margin:0 0 10px;line-height:1.5">${htmlEscape(l)}</p>`).join('')}<p style="color:#7a6153;font-size:12px;margin-top:20px">Ledgerly</p></div>`
});
async function mailAlert(to, name, what) {
  const m = mailBase('Security alert', [`Hi ${name || 'there'},`, `Your Ledgerly ${what} was just changed and you were signed out of all devices.`, 'If this was not you, contact support.']);
  return mailer.send({ to, subject: 'Your Ledgerly password was changed', text: m.text, html: m.html });
}

/* ---------- API ---------- */
async function api(req, res, url) {
  const m = req.method, p = url.pathname;
  if (m !== 'GET' && m !== 'HEAD') {
    const origin = req.headers.origin;
    if (origin && origin !== 'http://' + req.headers.host && origin !== 'https://' + req.headers.host && !ORIGINS.includes(origin)) return fail(res, 403, 'Blocked request origin.');
    if (!/application\/json/.test(req.headers['content-type'] || '') && p !== '/api/auth/logout') return fail(res, 415, 'Send JSON.');
  }
  const ip = ipOf(req);
  if (limited('all:' + ip, 300, 60e3)) return fail(res, 429, 'Too many requests. Slow down.');
  if (p === '/api/health' && m === 'GET') return send(res, 200, { status: 'ok' });

  if (p === '/api/auth/register' && m === 'POST') {
    if (limited('reg:' + ip, 10, 3600e3)) return fail(res, 429, 'Too many sign-ups from this network. Try later.');
    const b = await body(req), name = String(b.name || '').trim().replace(/\s+/g, ' '), username = String(b.username || '').trim().toLowerCase(), email = String(b.email || '').trim().toLowerCase();
    if (name.length < 2 || name.length > 40) return fail(res, 400, 'Enter your full name.');
    if (!UNAME.test(username)) return fail(res, 400, 'Username: 3–20 letters, numbers, dots or underscores.');
    if (!EMAIL.test(email)) return fail(res, 400, 'Enter a valid email address.');
    const bad = policy(b.password, name); if (bad) return fail(res, 400, bad);
    if (await store.findUser(username) || await store.findUser(email)) return fail(res, 409, 'That username or email is already in use.');
    const id = rand(9), u = { id, name, username, email, created: now(), autolock: 5, fails: 0, lockUntil: 0, pw: await hashPw(b.password) };
    try { await store.createUser(u); }
    catch (e) { if (e.code === 11000) return fail(res, 409, 'That username or email is already in use.'); throw e; }
    await startSession(res, id);
    return send(res, 201, { user: publicUser(u) });
  }
  if (p === '/api/auth/login' && m === 'POST') {
    if (limited('login:' + ip, 30, 600e3)) return fail(res, 429, 'Too many attempts from this network. Try again later.');
    const b = await body(req), u = await store.findUser(b.identifier), pw = String(b.password || '');
    if (u && u.lockUntil > now()) return fail(res, 429, 'Too many attempts. Try again in ' + Math.ceil((u.lockUntil - now()) / 1000) + ' seconds.', { retryAfter: Math.ceil((u.lockUntil - now()) / 1000) });
    const ok = await checkPw(pw, u && u.pw ? u.pw : DUMMY).catch(() => false);
    if (!u || !u.pw || !ok) {
      if (u) { u.fails = (u.fails || 0) + 1; if (u.fails >= 5) u.lockUntil = now() + Math.min(30 * 2 ** (u.fails - 5), 900) * 1000; await store.updateUser(u); }
      return fail(res, 401, 'Incorrect username/email or password.', u && u.fails < 5 ? { attemptsLeft: 5 - u.fails } : {});
    }
    u.fails = 0; u.lockUntil = 0; await store.updateUser(u); await startSession(res, u.id);
    return send(res, 200, { user: publicUser(u) });
  }
  if (p === '/api/auth/logout' && m === 'POST') {
    const t = cookies(req).ledgerly_sid; if (t) await store.deleteSession(sha(t));
    return send(res, 200, { ok: true }, { 'Set-Cookie': endCookie });
  }

  /* ----- everything below needs a signed-in user ----- */
  const user = await sessionUser(req);
  if (p === '/api/auth/me' && m === 'GET') return user ? send(res, 200, { user: publicUser(user) }) : fail(res, 401, 'Not signed in.');
  if (!user) return fail(res, 401, 'Not signed in.');

  if (p === '/api/auth/profile' && m === 'POST') {
    const b = await body(req), next = {};
    if (b.name !== undefined) { const n = String(b.name).trim().replace(/\s+/g, ' '); if (n.length < 2 || n.length > 40) return fail(res, 400, 'Enter your full name.'); next.name = n; }
    if (b.username !== undefined) { const x = String(b.username).trim().toLowerCase(); if (!UNAME.test(x)) return fail(res, 400, 'Username: 3–20 letters, numbers, dots or underscores.'); const o = await store.findUser(x); if (o && o.id !== user.id) return fail(res, 409, 'That username is already in use.'); next.username = x; }
    if (b.email !== undefined) { const x = String(b.email).trim().toLowerCase(); if (!EMAIL.test(x)) return fail(res, 400, 'Enter a valid email address.'); const o = await store.findUser(x); if (o && o.id !== user.id) return fail(res, 409, 'That email is already in use.'); next.email = x; }
    if (b.autolock !== undefined) { if (![0, 1, 5, 15, 30].includes(+b.autolock)) return fail(res, 400, 'Invalid auto-lock value.'); next.autolock = +b.autolock; }
    Object.assign(user, next);
    try { await store.updateUser(user); }
    catch (e) { if (e.code === 11000) return fail(res, 409, 'That username or email is already in use.'); throw e; }
    return send(res, 200, { user: publicUser(user) });
  }
  if (p === '/api/auth/password' && m === 'POST') {
    if (limited('pw:' + user.id, 10, 3600e3)) return fail(res, 429, 'Too many attempts. Try again later.');
    const b = await body(req);
    if (user.pw && !(await checkPw(String(b.current || ''), user.pw))) return fail(res, 400, 'Current password is incorrect.');
    const bad = policy(b.next, user.name); if (bad) return fail(res, 400, bad);
    if (user.pw && String(b.next) === String(b.current)) return fail(res, 400, 'Choose a password you are not using now.');
    user.pw = await hashPw(String(b.next));
    const keep = sha(cookies(req).ledgerly_sid || '');
    await store.updateUser(user);
    await store.revokeSessions(user.id, keep);
    mailAlert(user.email, user.name, 'password').catch(e => console.error('Mail error:', e.message));
    return send(res, 200, { ok: true });
  }

  /* ----- per-user documents (transactions, settings) ----- */
  if (p === '/api/data' && m === 'GET') {
    const docs = await store.getDocuments(user.id);
    return send(res, 200, { docs: Object.entries(docs).map(([id, data]) => ({ id, data })) });
  }
  const mm = p.match(/^\/api\/data\/([A-Za-z0-9_-]{1,64})$/);
  if (mm) {
    const id = mm[1];
    if (m === 'GET') return send(res, 200, await store.getDocument(user.id, id));
    if (m === 'PUT') {
      const b = await body(req);
      if (!b || typeof b !== 'object' || Array.isArray(b)) return fail(res, 400, 'Body must be a JSON object.');
      const docs = await store.getDocuments(user.id);
      if (!Object.prototype.hasOwnProperty.call(docs, id) && Object.keys(docs).length >= 20000) return fail(res, 413, 'Storage limit reached.');
      await store.setDocument(user.id, id, b); return send(res, 200, { ok: true });
    }
    if (m === 'DELETE') { await store.deleteDocument(user.id, id); return send(res, 200, { ok: true }); }
  }
  return fail(res, 404, 'Not found.');
}

/* ---------- static files ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; script-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
function serve(req, res, url) {
  let rel = decodeURIComponent(url.pathname); if (rel.endsWith('/')) rel += 'index.html';
  if (rel === '/js/config.js') { res.writeHead(200, { 'Content-Type': TYPES['.js'], 'Cache-Control': 'no-store' }); return res.end('window.LEDGERLY_API = location.origin;'); }
  const file = path.normalize(path.join(ROOT, rel));
  const inside = file.startsWith(ROOT + path.sep) && !/(^|[\\/])(\.|server[\\/]|node_modules[\\/]|docs[\\/])/.test(path.relative(ROOT, file));
  if (!inside || !TYPES[path.extname(file)] || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)], 'Content-Security-Policy': CSP, 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(file).pipe(res);
}

async function handleRequest(req, res) {
  try {
    await initialize();
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return serve(req, res, url);
  } catch (e) {
    if (res.headersSent) return res.end();
    if (e && e.status) return fail(res, e.status, e.message);
    if (e.code === 'MONGODB_URI_REQUIRED') {
      console.error('Ledgerly configuration error: MONGODB_URI is required for this deployment.');
      return fail(res, 503, 'Server configuration error: MONGODB_URI is required.');
    }
    console.error('Request failed:', e.code || e.name || 'unknown error');
    return fail(res, 500, 'Something went wrong.');
  }
}

let server = null, stopping = false;
async function start() {
  await initialize();
  server = http.createServer(handleRequest);
  server.listen(PORT, () => console.log(`Ledgerly server running at http://localhost:${PORT}  (email notifications: ${process.env.RESEND_API_KEY ? 'Resend' : 'development outbox'}; storage: ${process.env.MONGODB_URI ? 'MongoDB' : 'JSON file'})`));
}
async function shutdown() {
  if (stopping || !server || !server.listening) return;
  stopping = true;
  server.close(async () => {
    try { await store.close(); }
    catch (e) { console.error('Ledgerly shutdown persistence failed:', e.code || e.name || 'unknown error'); process.exitCode = 1; }
  });
}

if (require.main === module) {
  start().catch(e => {
    console.error('Ledgerly startup failed:', e.message);
    process.exitCode = 1;
  });
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = { handleRequest };
