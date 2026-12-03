'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { jsonRequest, login, register, startServer } = require('./helpers');

test('per-user documents require a session and persist across restarts', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledgerly-data-'));
  let server = await startServer(dataDir);
  t.after(async () => {
    await server.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  const denied = await jsonRequest(server.baseUrl, '/api/data');
  assert.equal(denied.status, 401);

  const { cookie, credentials } = await register(server.baseUrl);
  const document = { total: 1250, note: 'test-only transaction' };
  const saved = await jsonRequest(server.baseUrl, '/api/data/tx_test', {
    method: 'PUT',
    cookie,
    body: document
  });
  assert.equal(saved.status, 200);

  await server.stop();
  server = await startServer(dataDir);
  const persistedCookie = await login(server.baseUrl, credentials);
  const readBack = await jsonRequest(server.baseUrl, '/api/data/tx_test', { cookie: persistedCookie });
  assert.deepEqual((await readBack.json()).data, document);

  const deleted = await jsonRequest(server.baseUrl, '/api/data/tx_test', {
    method: 'DELETE',
    cookie: persistedCookie
  });
  assert.equal(deleted.status, 200);
  const missing = await jsonRequest(server.baseUrl, '/api/data/tx_test', { cookie: persistedCookie });
  assert.deepEqual(await missing.json(), { exists: false });
});
