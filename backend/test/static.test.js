'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { jsonRequest, login, register, startServer } = require('./helpers');

test('serves the polished client while keeping server and environment files private', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledgerly-static-'));
  let server = await startServer(dataDir);
  t.after(async () => {
    await server.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  for (const [route, expected] of [
    ['/', 'Ledgerly'],
    ['/css/styles.css', ':root'],
    ['/js/app.js', 'LedgerlyRuntime'],
    ['/js/local-runtime.js', 'localStorage']
  ]) {
    const response = await fetch(`${server.baseUrl}${route}`);
    assert.equal(response.status, 200, `${route} should load`);
    assert.match(await response.text(), new RegExp(expected));
  }

  for (const route of ['/backend/server.js', '/backend/.env', '/database/data/db.json', '/.env']) {
    const response = await fetch(`${server.baseUrl}${route}`);
    assert.equal(response.status, 404, `${route} should not be public`);
  }

  const unauthorized = await jsonRequest(server.baseUrl, '/api/data');
  assert.equal(unauthorized.status, 401);
  const { cookie, credentials } = await register(server.baseUrl);
  await jsonRequest(server.baseUrl, '/api/data/settings', {
    method: 'PUT',
    cookie,
    body: { theme: 'dark' }
  });

  await server.stop();
  server = await startServer(dataDir);
  const persistedCookie = await login(server.baseUrl, credentials);
  const persisted = await jsonRequest(server.baseUrl, '/api/data/settings', { cookie: persistedCookie });
  assert.deepEqual((await persisted.json()).data, { theme: 'dark' });
});
