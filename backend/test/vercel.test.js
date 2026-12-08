'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledgerly-vercel-'));
process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = '';
process.env.SUPABASE_SERVICE_ROLE_KEY = '';
process.env.COOKIE_SECURE = '0';
process.env.DATA_FILE = path.join(dataDir, 'db.json');
const handler = require('../api');

test('frontend API config uses its host except in browser-local file mode', () => {
  const config = fs.readFileSync(path.resolve(__dirname, '../../frontend/js/config.js'), 'utf8');
  for (const [location, expected] of [
    [{ protocol: 'https:', origin: 'https://ledgerly.example' }, 'https://ledgerly.example'],
    [{ protocol: 'file:', origin: 'null' }, '']
  ]) {
    const context = { location, window: {} };
    vm.runInNewContext(config, context);
    assert.equal(context.window.LEDGERLY_API, expected);
  }
});

test('Vercel backend service handles API paths and protects authenticated routes', async t => {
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
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });

  const privateRoute = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(privateRoute.status, 401);
  assert.equal((await privateRoute.json()).error, 'Not signed in.');
});
