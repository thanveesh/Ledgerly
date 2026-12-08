'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');
const { randomBytes } = require('node:crypto');

const SERVER_DIR = path.resolve(__dirname, '..');

async function unusedPort() {
  const listener = http.createServer();
  await new Promise((resolve, reject) => {
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', resolve);
  });
  const { port } = listener.address();
  await new Promise(resolve => listener.close(resolve));
  return port;
}

async function startServer(dataDir) {
  const port = await unusedPort();
  const child = spawn(process.execPath, [path.join(SERVER_DIR, 'server.js')], {
    cwd: SERVER_DIR,
    env: {
      ...process.env,
      COOKIE_SECURE: '0',
      DATA_FILE: path.join(dataDir, 'db.json'),
      SUPABASE_URL: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      NODE_ENV: 'test',
      OUTBOX_DIR: path.join(dataDir, 'outbox'),
      PORT: String(port)
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 15000;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Test server exited with code ${child.exitCode}:\n${output}`);
    }
    try {
      const response = await fetch(`${baseUrl}/api/auth/me`);
      if (response.status === 401) {
        return { baseUrl, child, stop: () => stopServer(child) };
      }
    } catch (error) {
      if (error.name !== 'TypeError') throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  child.kill();
  throw new Error(`Test server did not become ready:\n${output}`);
}

async function stopServer(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  child.kill();
  await Promise.race([
    new Promise(resolve => child.once('exit', resolve)),
    new Promise(resolve => setTimeout(resolve, 5000))
  ]);
  if (child.exitCode === null && child.signalCode === null) child.kill();
}

async function jsonRequest(baseUrl, route, { body, cookie, method = 'GET' } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  return fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

async function register(baseUrl) {
  const suffix = randomBytes(5).toString('hex');
  const credentials = {
    name: 'Ledgerly Test',
    username: `test_${suffix}`,
    email: `test_${suffix}@example.test`,
    password: `Ldg!${suffix}Aa9`
  };
  const response = await jsonRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: credentials
  });
  assert.equal(response.status, 201);
  const { user } = await response.json();
  const cookie = response.headers.get('set-cookie').split(';', 1)[0];
  return { cookie, credentials, user };
}

async function login(baseUrl, credentials) {
  const response = await jsonRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identifier: credentials.username, password: credentials.password }
  });
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie').split(';', 1)[0];
  return cookie;
}

module.exports = { jsonRequest, login, register, startServer };
