'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const mailer = require('../services/mailer');

test('production without Resend credentials does not write development email to disk', async t => {
  const outbox = fs.mkdtempSync(path.join(os.tmpdir(), 'ledgerly-mail-'));
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    OUTBOX_DIR: process.env.OUTBOX_DIR
  };
  process.env.NODE_ENV = 'production';
  delete process.env.RESEND_API_KEY;
  process.env.OUTBOX_DIR = outbox;
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fs.rmSync(outbox, { recursive: true, force: true });
  });

  const result = await mailer.send({ to: 'user@example.test', subject: 'Test', text: 'Private test', html: '<p>Private test</p>' });
  assert.deepEqual(result, { mode: 'disabled' });
  assert.deepEqual(fs.readdirSync(outbox), []);
});
