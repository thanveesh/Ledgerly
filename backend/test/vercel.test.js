'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledgerly-vercel-'));
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = '';
process.env.COOKIE_SECURE = '0';
process.env.DATA_FILE = path.join(dataDir, 'db.json');
const handler = require('../../api/index');

test('Vercel API routing serves same-origin config and protects authenticated routes', async t => {
  const server = http.createServer(handler);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const config = await fetch(`${baseUrl}/api/index?path=__config`);
  assert.equal(config.status, 200);
  assert.match(await config.text(), /window\.LEDGERLY_API = location\.origin;/);

  const health = await fetch(`${baseUrl}/api/index?path=health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });

  const privateRoute = await fetch(`${baseUrl}/api/index?path=auth/me`);
  assert.equal(privateRoute.status, 401);
  assert.equal((await privateRoute.json()).error, 'Not signed in.');
});
