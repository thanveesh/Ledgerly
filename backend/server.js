'use strict';
/*
  Ledgerly backend (Node 20+, install dependencies from the project root).
    node server.js        then open http://localhost:3000

  What it does
    - Accounts: register, login, logout, profile, change password (scrypt hashing, lockout, HttpOnly session cookie)
    - Per-user data: transactions and settings (PUT/GET/DELETE /api/data)
    - Serves the frontend directory so the app and API share an origin
*/
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { port: PORT, staticRoot: ROOT } = require('./config');
const store = require('./database/store');
const { handleApi } = require('./routes/api');
const { fail } = require('./utils/http');
let initialization;
function initialize() {
  if (!initialization) initialization = store.init().catch(e => { initialization = null; throw e; });
  return initialization;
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
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return serve(req, res, url);
  } catch (e) {
    if (res.headersSent) return res.end();
    if (e && e.status) return fail(res, e.status, e.message);
    if (e.code === 'SUPABASE_CONFIG_REQUIRED' || e.code === 'SUPABASE_CONFIG_INCOMPLETE') {
      console.error('Ledgerly configuration error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for this deployment.');
      return fail(res, 503, 'Server configuration error: Supabase configuration is required.');
    }
    console.error('Request failed:', e.code || e.name || 'unknown error');
    return fail(res, 500, 'Something went wrong.');
  }
}

let server = null, stopping = false;
async function start() {
  await initialize();
  server = http.createServer(handleRequest);
  server.listen(PORT, () => console.log(`Ledgerly server running at http://localhost:${PORT}  (email notifications: ${process.env.RESEND_API_KEY ? 'Resend' : 'development outbox'}; storage: ${process.env.SUPABASE_URL ? 'Supabase' : 'JSON file'})`));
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
