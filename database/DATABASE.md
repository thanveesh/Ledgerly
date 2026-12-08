# Data model, API, and Supabase

## Storage

The backend uses Supabase in production and supports the local JSON adapter for development. Apply
[`supabase-schema.sql`](./supabase-schema.sql) to the Supabase project, then configure `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` in the backend environment. The service-role key is secret and must never be exposed to the browser.
Production and Vercel preview startup fails explicitly if either setting is missing or the schema cannot be reached.

The schema creates three tables:

- `ledgerly_users`: account fields and password hashes in a JSONB `data` column; normalized username and email columns are unique.
- `ledgerly_user_documents`: each user's transaction/settings documents, keyed by user ID and document ID.
- `ledgerly_sessions`: hashed session identifiers, user IDs, and expiry timestamps.

Row-level security is enabled on all three tables. The backend uses the service-role key, which bypasses RLS; keep it on the server
and apply normal least-privilege controls to deployment access. User documents and sessions have foreign keys to the user table.

Without either Supabase setting, non-production local development uses `database/data/db.json` by default. Set `DATA_FILE` to
change its location. Do not use this JSON file adapter for production, concurrent access, or multi-instance deployments.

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

`backend/services/mailer.js` sends password-change notifications through Resend when `RESEND_API_KEY` is configured. Without it,
messages are written to `backend/outbox/` and the server console for local development.
