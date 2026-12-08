'use strict';

const fs = require('node:fs');
const path = require('node:path');

const FILE = process.env.DATA_FILE || path.join(__dirname, '..', '..', 'database', 'data', 'db.json');
const empty = () => ({ users: {}, docs: {}, sessions: {} });
const db = empty();
let supabase = null, initPromise = null;
let writes = Promise.resolve();

try {
  const saved = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const name of Object.keys(db)) {
    if (saved[name] && typeof saved[name] === 'object' && !Array.isArray(saved[name])) db[name] = saved[name];
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw new Error('Could not read the local data file. Check its JSON format and DATA_FILE.');
}

function persistLocal() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const temporary = FILE + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(db));
  fs.renameSync(temporary, FILE);
}

function flush() {
  const next = writes.then(() => {
    if (!supabase) persistLocal();
  });
  writes = next.catch(() => {});
  return next;
}

async function execute(query, operation) {
  const { data, error } = await query;
  if (error) {
    const failure = new Error(`Supabase ${operation} failed.`);
    if (error.code) failure.code = error.code;
    throw failure;
  }
  return data;
}

async function connectSupabase(url, serviceRoleKey) {
  const { createClient } = require('@supabase/supabase-js');
  const client = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
  });
  await execute(client.from('ledgerly_users').select('id').limit(1), 'schema check');
  supabase = client;
}

async function init() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url && !serviceRoleKey) {
    const deployed = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'development';
    if (process.env.NODE_ENV === 'production' || deployed) {
      const error = new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in production and Vercel preview deployments.');
      error.code = 'SUPABASE_CONFIG_REQUIRED';
      throw error;
    }
    return;
  }
  if (!url || !serviceRoleKey) {
    const error = new Error('Both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured.');
    error.code = 'SUPABASE_CONFIG_INCOMPLETE';
    throw error;
  }
  if (!initPromise) {
    initPromise = connectSupabase(url, serviceRoleKey).catch(error => {
      initPromise = null;
      if (error.code === 'MODULE_NOT_FOUND') throw error;
      const failure = new Error('Could not connect to or initialize Supabase. Verify its URL, schema, network access, and service role key.');
      if (error.code) failure.code = error.code;
      throw failure;
    });
  }
  return initPromise;
}

async function findUser(identifier) {
  const value = String(identifier || '').trim().toLowerCase();
  if (supabase) {
    const byUsername = await execute(
      supabase.from('ledgerly_users').select('data').eq('username', value).maybeSingle(),
      'user lookup'
    );
    if (byUsername) return byUsername.data;
    const byEmail = await execute(
      supabase.from('ledgerly_users').select('data').eq('email', value).maybeSingle(),
      'user lookup'
    );
    return byEmail ? byEmail.data : null;
  }
  return Object.values(db.users).find(user => user.username === value || user.email === value) || null;
}

async function getUser(id) {
  if (supabase) {
    const row = await execute(supabase.from('ledgerly_users').select('data').eq('id', id).maybeSingle(), 'user lookup');
    return row ? row.data : null;
  }
  return db.users[id] || null;
}

async function createUser(user) {
  if (supabase) {
    await execute(supabase.from('ledgerly_users').insert({
      id: user.id,
      username: user.username.toLowerCase(),
      email: user.email.toLowerCase(),
      data: user
    }), 'user creation');
    return;
  }
  db.users[user.id] = user;
  db.docs[user.id] = {};
  await flush();
}

async function updateUser(user) {
  if (supabase) {
    await execute(supabase.from('ledgerly_users').upsert({
      id: user.id,
      username: user.username.toLowerCase(),
      email: user.email.toLowerCase(),
      data: user
    }, { onConflict: 'id' }), 'user update');
    return;
  }
  db.users[user.id] = user;
  await flush();
}

async function getSession(tokenHash) {
  if (supabase) {
    const row = await execute(
      supabase.from('ledgerly_sessions').select('user_id,expires_at').eq('token_hash', tokenHash).maybeSingle(),
      'session lookup'
    );
    return row ? { uid: row.user_id, exp: Number(row.expires_at) } : null;
  }
  return db.sessions[tokenHash] || null;
}

async function saveSession(tokenHash, session) {
  if (supabase) {
    await execute(supabase.from('ledgerly_sessions').upsert({
      token_hash: tokenHash,
      user_id: session.uid,
      expires_at: session.exp
    }, { onConflict: 'token_hash' }), 'session save');
    return;
  }
  db.sessions[tokenHash] = session;
  await flush();
}

async function deleteSession(tokenHash) {
  if (supabase) {
    await execute(supabase.from('ledgerly_sessions').delete().eq('token_hash', tokenHash), 'session deletion');
    return;
  }
  delete db.sessions[tokenHash];
  await flush();
}

async function revokeSessions(userId, keepTokenHash) {
  if (supabase) {
    await execute(
      supabase.from('ledgerly_sessions').delete().eq('user_id', userId).neq('token_hash', keepTokenHash),
      'session revocation'
    );
    return;
  }
  for (const key in db.sessions) {
    if (db.sessions[key].uid === userId && key !== keepTokenHash) delete db.sessions[key];
  }
  await flush();
}

async function purgeExpiredSessions(timestamp) {
  if (supabase) {
    await execute(supabase.from('ledgerly_sessions').delete().lt('expires_at', timestamp), 'expired session cleanup');
    return;
  }
  let changed = false;
  for (const key in db.sessions) {
    if (db.sessions[key].exp < timestamp) {
      delete db.sessions[key];
      changed = true;
    }
  }
  if (changed) await flush();
}

async function getDocuments(userId) {
  if (supabase) {
    const rows = await execute(
      supabase.from('ledgerly_user_documents').select('document_id,data').eq('user_id', userId),
      'document listing'
    );
    return Object.fromEntries(rows.map(row => [row.document_id, row.data]));
  }
  return db.docs[userId] || {};
}

async function getDocument(userId, documentId) {
  if (supabase) {
    const row = await execute(
      supabase.from('ledgerly_user_documents').select('data').eq('user_id', userId).eq('document_id', documentId).maybeSingle(),
      'document lookup'
    );
    return row ? { exists: true, data: row.data } : { exists: false };
  }
  const docs = await getDocuments(userId);
  return Object.prototype.hasOwnProperty.call(docs, documentId)
    ? { exists: true, data: docs[documentId] }
    : { exists: false };
}

async function setDocument(userId, documentId, value) {
  if (supabase) {
    await execute(supabase.from('ledgerly_user_documents').upsert({
      user_id: userId,
      document_id: documentId,
      data: value
    }, { onConflict: 'user_id,document_id' }), 'document save');
    return;
  }
  const docs = db.docs[userId] || (db.docs[userId] = {});
  docs[documentId] = value;
  await flush();
}

async function deleteDocument(userId, documentId) {
  if (supabase) {
    await execute(
      supabase.from('ledgerly_user_documents').delete().eq('user_id', userId).eq('document_id', documentId),
      'document deletion'
    );
    return;
  }
  if (db.docs[userId]) delete db.docs[userId][documentId];
  await flush();
}

async function close() {
  await flush();
  supabase = null;
  initPromise = null;
}

module.exports = {
  init, close, findUser, getUser, createUser, updateUser, getSession,
  saveSession, deleteSession, revokeSessions, purgeExpiredSessions,
  getDocuments, getDocument, setDocument, deleteDocument
};
