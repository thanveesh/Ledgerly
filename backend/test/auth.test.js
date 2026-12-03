'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { jsonRequest, login, register, startServer } = require('./helpers');

test('authentication, password changes, and session data survive a restart', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledgerly-auth-'));
  let server = await startServer(dataDir);
  t.after(async () => {
    await server.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  const { credentials, user } = await register(server.baseUrl);
  const rejected = await jsonRequest(server.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identifier: credentials.username, password: 'wrong-password' }
  });
  assert.equal(rejected.status, 401);

  const cookie = await login(server.baseUrl, credentials);
  const me = await jsonRequest(server.baseUrl, '/api/auth/me', { cookie });
  assert.equal((await me.json()).user.id, user.id);

  const changed = await jsonRequest(server.baseUrl, '/api/auth/password', {
    method: 'POST',
    cookie,
    body: { current: credentials.password, next: 'Next!Pass92Aa' }
  });
  assert.equal(changed.status, 200);

  await server.stop();
  server = await startServer(dataDir);
  const persistedCookie = await login(server.baseUrl, {
    ...credentials,
    password: 'Next!Pass92Aa'
  });
  const persistedMe = await jsonRequest(server.baseUrl, '/api/auth/me', { cookie: persistedCookie });
  assert.equal((await persistedMe.json()).user.id, user.id);

  const logout = await jsonRequest(server.baseUrl, '/api/auth/logout', {
    method: 'POST',
    cookie: persistedCookie
  });
  assert.equal(logout.status, 200);
  const unauthorized = await jsonRequest(server.baseUrl, '/api/auth/me', { cookie: persistedCookie });
  assert.equal(unauthorized.status, 401);
});
