'use strict';
/* Sends password-change notifications with Resend; development without it writes to a local outbox. */
const fs = require('fs'), path = require('path');
async function send({ to, subject, text, html }) {
  const from = process.env.MAIL_FROM || 'Ledgerly <no-reply@localhost>';
  if (process.env.RESEND_API_KEY) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text, html })
    });
    if (!r.ok) throw new Error('Resend rejected the email (' + r.status + ')');
    return { mode: 'resend' };
  }
  if (process.env.NODE_ENV === 'production') return { mode: 'disabled' };
  const dir = process.env.OUTBOX_DIR || path.join(__dirname, '..', 'outbox');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, Date.now() + '-' + to.replace(/[^a-z0-9@.]/gi, '_') + '.txt');
  fs.writeFileSync(file, `From: ${from}\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`);
  console.log(`\n[DEV MAIL - not really sent] To: ${to}\nSubject: ${subject}\n${text}\n(saved to ${file}. Set RESEND_API_KEY to send real email.)\n`);
  return { mode: 'dev' };
}
module.exports = { send };
