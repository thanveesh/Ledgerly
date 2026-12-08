'use strict';

const fs = require('fs'), path = require('path');
const FILE = process.env.DATA_FILE || path.join(__dirname, '..', '..', 'database', 'data', 'db.json');
const NAMES = ['users', 'docs', 'sessions'];
const empty = () => Object.fromEntries(NAMES.map(name => [name, {}]));
const db = empty();
const collectionPrefix = process.env.MONGODB_COLLECTION_PREFIX || 'ledgerly_';
let hasLocalData = false, client = null, mongoDb = null, initPromise = null;
let writes = Promise.resolve();

try {
  const saved = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const name of NAMES) {
    if (saved[name] && typeof saved[name] === 'object' && !Array.isArray(saved[name])) {
      db[name] = saved[name];
      if (Object.keys(saved[name]).length) hasLocalData = true;
    }
  }
} catch (e) {
  if (e.code !== 'ENOENT') throw new Error('Could not read the local data file. Check its JSON format and DATA_FILE.');
}

const localDb = JSON.parse(JSON.stringify(db));
const collection = name => mongoDb.collection(collectionPrefix + name);

function persistLocal() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, FILE);
}

function flush() {
  const next = writes.then(() => {
    if (!mongoDb) persistLocal();
  });
  writes = next.catch(() => {});
  return next;
}

async function writeLocalRecordsToMongo() {
  for (const name of NAMES) {
    const records = Object.entries(localDb[name]);
    if (records.length) {
      await collection(name).bulkWrite(records.map(([key, value]) => ({
        replaceOne: { filter: { _id: key }, replacement: { _id: key, value }, upsert: true }
      })), { ordered: false });
    }
  }
}

async function connectMongo(uri) {
  let MongoClient;
  try { ({ MongoClient } = require('mongodb')); }
  catch (e) { throw new Error('MongoDB is configured but its driver is missing. Run npm install in the server folder.'); }

  client = new MongoClient(uri, { maxPoolSize: 5 });
  try {
    await client.connect();
    mongoDb = client.db(process.env.MONGODB_DB || undefined);
    await collection('users').createIndex({ 'value.username': 1 }, { unique: true, name: 'ledgerly_username_unique' });
    await collection('users').createIndex({ 'value.email': 1 }, { unique: true, name: 'ledgerly_email_unique' });
    await collection('sessions').createIndex({ 'value.uid': 1 }, { name: 'ledgerly_session_user' });

    const existing = await Promise.all(NAMES.map(name => collection(name).findOne({}, { projection: { _id: 1 } })));
    if (!existing.some(Boolean) && hasLocalData) {
      await writeLocalRecordsToMongo();
      console.log('Imported existing local Ledgerly data into MongoDB.');
    }
    await collection('resets').deleteMany({});
    await collection('tokens').deleteMany({});
  } catch (e) {
    if (client) await client.close().catch(() => {});
    client = null;
    mongoDb = null;
    throw e;
  }
}

async function init() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    const deployed = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'development';
    if (process.env.NODE_ENV === 'production' || deployed) {
      const error = new Error('MONGODB_URI is required in production and Vercel preview deployments.');
      error.code = 'MONGODB_URI_REQUIRED';
      throw error;
    }
    return;
  }
  if (!initPromise) {
    initPromise = connectMongo(uri).catch(e => {
      initPromise = null;
      if (e.code === 'MODULE_NOT_FOUND') throw e;
      throw new Error('Could not connect to or initialize MongoDB. Verify MONGODB_URI, MONGODB_DB, network access, and credentials.');
    });
  }
  return initPromise;
}

async function findUser(identifier) {
  const value = String(identifier || '').trim().toLowerCase();
  if (mongoDb) {
    const row = await collection('users').findOne({
      $or: [{ 'value.username': value }, { 'value.email': value }]
    }, { projection: { value: 1 } });
    return row ? row.value : null;
  }
  return Object.values(db.users).find(user => user.username === value || user.email === value) || null;
}

async function getUser(id) {
  if (mongoDb) {
    const row = await collection('users').findOne({ _id: id }, { projection: { value: 1 } });
    return row ? row.value : null;
  }
  return db.users[id] || null;
}

async function createUser(user) {
  if (mongoDb) {
    await collection('users').insertOne({ _id: user.id, value: user });
    await collection('docs').updateOne({ _id: user.id }, { $setOnInsert: { value: {} } }, { upsert: true });
    return;
  }
  db.users[user.id] = user;
  db.docs[user.id] = {};
  await flush();
}

async function updateUser(user) {
  if (mongoDb) {
    await collection('users').updateOne({ _id: user.id }, { $set: { value: user } });
    return;
  }
  db.users[user.id] = user;
  await flush();
}

async function getSession(tokenHash) {
  if (mongoDb) {
    const row = await collection('sessions').findOne({ _id: tokenHash }, { projection: { value: 1 } });
    return row ? row.value : null;
  }
  return db.sessions[tokenHash] || null;
}

async function saveSession(tokenHash, session) {
  if (mongoDb) {
    await collection('sessions').replaceOne({ _id: tokenHash }, { _id: tokenHash, value: session }, { upsert: true });
    return;
  }
  db.sessions[tokenHash] = session;
  await flush();
}

async function deleteSession(tokenHash) {
  if (mongoDb) {
    await collection('sessions').deleteOne({ _id: tokenHash });
    return;
  }
  delete db.sessions[tokenHash];
  await flush();
}

async function revokeSessions(userId, keepTokenHash) {
  if (mongoDb) {
    await collection('sessions').deleteMany({ 'value.uid': userId, _id: { $ne: keepTokenHash } });
    return;
  }
  for (const key in db.sessions) {
    if (db.sessions[key].uid === userId && key !== keepTokenHash) delete db.sessions[key];
  }
  await flush();
}

async function purgeExpiredSessions(timestamp) {
  if (mongoDb) {
    await collection('sessions').deleteMany({ 'value.exp': { $lt: timestamp } });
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
  if (mongoDb) {
    const row = await collection('docs').findOne({ _id: userId }, { projection: { value: 1 } });
    return row && row.value && typeof row.value === 'object' && !Array.isArray(row.value) ? row.value : {};
  }
  return db.docs[userId] || {};
}

async function getDocument(userId, documentId) {
  const docs = await getDocuments(userId);
  return Object.prototype.hasOwnProperty.call(docs, documentId)
    ? { exists: true, data: docs[documentId] }
    : { exists: false };
}

async function setDocument(userId, documentId, value) {
  if (mongoDb) {
    await collection('docs').updateOne(
      { _id: userId },
      { $set: { [`value.${documentId}`]: value } },
      { upsert: true }
    );
    return;
  }
  const docs = db.docs[userId] || (db.docs[userId] = {});
  docs[documentId] = value;
  await flush();
}

async function deleteDocument(userId, documentId) {
  if (mongoDb) {
    await collection('docs').updateOne({ _id: userId }, { $unset: { [`value.${documentId}`]: '' } });
    return;
  }
  if (db.docs[userId]) delete db.docs[userId][documentId];
  await flush();
}

async function close() {
  await flush();
  if (client) {
    await client.close();
    client = null;
    mongoDb = null;
    initPromise = null;
  }
}

module.exports = {
  init, close, findUser, getUser, createUser, updateUser, getSession,
  saveSession, deleteSession, revokeSessions, purgeExpiredSessions,
  getDocuments, getDocument, setDocument, deleteDocument
};
