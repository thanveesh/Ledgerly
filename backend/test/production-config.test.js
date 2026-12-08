'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

test('production and preview deployments require MongoDB without printing credentials', () => {
  const backend = path.resolve(__dirname, '..');
  for (const deploymentEnv of [
    { NODE_ENV: 'production', VERCEL_ENV: '' },
    { NODE_ENV: 'test', VERCEL_ENV: 'preview' }
  ]) {
    const result = spawnSync(process.execPath, [
      '-e',
      "require('./database/store').init().then(() => process.exit(1)).catch(e => { console.log(e.message); console.log(e.code); })"
    ], {
      cwd: backend,
      encoding: 'utf8',
      env: { ...process.env, ...deploymentEnv, MONGODB_URI: '' }
    });

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /MONGODB_URI is required/);
    assert.match(result.stdout, /MONGODB_URI_REQUIRED/);
    assert.doesNotMatch(result.stdout + result.stderr, /mongodb\+srv:\/\/|mongodb:\/\//);
  }
});
