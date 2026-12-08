# Data model, API, and MongoDB

## Storage

The backend supports local JSON storage and MongoDB storage. Set `MONGODB_URI` and `MONGODB_DB` in `backend/.env` to enable MongoDB.
When the selected database has no Ledgerly records and `database/data/db.json` exists, existing local data is imported at startup.
MongoDB then becomes the source of truth. The adapter uses three collections, prefixed with `ledgerly_` by default:

- `ledgerly_users`: user accounts and password hashes
- `ledgerly_docs`: per-user transaction and settings documents
- `ledgerly_sessions`: hashed session identifiers and expiry times

Each MongoDB record has a string `_id` and a `value` document. Set `MONGODB_COLLECTION_PREFIX` to change the prefix. MongoDB
mode uses record-level operations and reuses a module-scoped client in warm serverless instances. The local JSON adapter remains
for development only and is not suitable for concurrent or serverless deployments.

The JSON database is stored at `database/data/db.json` by default. Set `DATA_FILE` to change its location. Legacy password-reset
records are not loaded, and old MongoDB `ledgerly_resets` and `ledgerly_tokens` collections are cleared during startup.

## API

All API request/response bodies are JSON. The `ledgerly_sid` session cookie is HttpOnly.

| Method and path | Purpose |
|---|---|
| GET `/api/health` | Readiness check after storage initialization |
| POST `/api/auth/register` `{name, username, email, password}` | Create account and sign in |
| POST `/api/auth/login` `{identifier, password}` | Sign in with username or email |
| POST `/api/auth/logout` | End the session |
| GET `/api/auth/me` | Current user or 401 |
| POST `/api/auth/profile` `{name?, username?, email?, autolock?}` | Update profile |
| POST `/api/auth/password` `{current, next}` | Change password, revoke other sessions |
| GET `/api/data` | List this user's documents |
| GET/PUT/DELETE `/api/data/:id` | Read, write, or delete one document |

Users can change their password from the signed-in Account page.

## Optional email notification

`backend/services/mailer.js` sends password-change notifications through Resend when `RESEND_API_KEY` is configured. Without it, messages
are written to `backend/outbox/` and the server console for local development.
