# Ledgerly – Personal Finance Tracker

A personal finance web app with private accounts, a spending dashboard, sample payments, and insights from your transaction data.

## Run locally

Needs **Node.js 20 or newer**. In PowerShell, from the project directory:

```powershell
npm install
Copy-Item backend\.env.example backend\.env
notepad backend\.env
npm start
```

By default, local development uses the JSON file at `database/data/db.json`. To use Supabase locally, create a Supabase project,
apply `database/supabase-schema.sql` in its SQL Editor, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in
`backend/.env`. The app serves the website at **http://localhost:3000**. To stop it, press **Ctrl+C** in the terminal.

Run the server integration checks from the project directory with `npm test`.

### Supabase setup

1. Create a Supabase project and run `database/supabase-schema.sql` in its SQL Editor.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env`. Keep the service role key server-side only; never put it in frontend code or a public-prefixed variable.
3. Start the server with `npm start`.

Keep `.env` private; never commit or paste credentials into chat. With no Supabase settings, local development uses the JSON file.
Production and Vercel preview require Supabase configuration.

### Authentication behavior

Sign in and sign up use a username/email and password. Users can change their password while signed in from **Account → Security**.
Keep your password safe; recovery is not available. Optional Resend settings send a notification when a signed-in user changes
their password. They are not needed to run the app.

## Run without the server

Open `frontend/index.html` in a browser to use browser-local storage. This mode does not connect to a server or sync data.

## Deploy

### Vercel

Ledgerly deploys as two Vercel services in one project: the static frontend (`ledgerly`, rooted at `frontend/`) and the Node.js
backend (`backend`, rooted at the repository root). `vercel.json` routes `/api/*` to the backend and all other paths to the
frontend. The frontend calls the API through same-origin `/api/*` URLs, so no internal service binding is needed. Supabase is
required in production; the local JSON fallback is rejected when `NODE_ENV=production`.

1. Import the repository into Vercel with the repository root as the project root.
2. Configure the environment variables listed below for each deployment environment. Do not upload `.env` files.
3. Deploy. Production cookies are marked `Secure`.

Set these variables in Vercel **Production**, **Preview**, and **Development** as applicable:

| Variable | Required | Notes |
|---|---|---|
| `SUPABASE_URL` | Yes | Project URL from the Supabase dashboard. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Secret server-side key; never expose it to frontend code. |
| `RESEND_API_KEY` | No | Secret; enables password-change notification email. |
| `MAIL_FROM` | No | Verified Resend sender address when email is enabled. |
| `ALLOWED_ORIGIN` | No | Only needed for an additional trusted browser origin; same-origin Vercel requests need no CORS setting. |

Use Vercel's Environment Variables UI or `vercel env add` for each environment. For local Vercel development, run
`vercel env pull .env.local` and use `vercel dev`; `.env.local` is ignored by Git. For the standalone local server, copy
`backend/.env.example` to `backend/.env`.
Production email notifications are disabled unless `RESEND_API_KEY` is configured; development without it writes to the local outbox.

The in-memory request rate limits are per function process and are not a global Vercel rate limit. Add a shared rate-limit service
before relying on them for abuse protection at scale.

### Other Node hosts

The app can also run on a Node host or in the included Dockerfile. Configure `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` in the host's environment; keep the service role key private.

## Project structure

```
frontend/                                 HTML, CSS, and browser JavaScript source
backend/                                  Node API, environment config, persistence, services, and tests
backend/config/                           Environment loading and runtime settings
backend/database/                         Supabase/JSON persistence adapter
backend/routes/                           HTTP API route handling
backend/services/                         Email delivery integration
backend/utils/                            Shared HTTP response helpers
database/                                 data model docs and ignored local JSON data
database/DATABASE.md                      data model and API reference
backend/test/                             authentication, persistence, and static-file tests
backend/api/, backend/routes/, vercel.json Vercel entrypoint, API handlers, and service routing
scripts/                                  startup helpers and legacy static build script
README.md, Dockerfile, render.yaml        project guidance, container, and Render deployment configuration
```

## Security

The server uses scrypt password hashing, HttpOnly + SameSite session cookies (Secure in production), login lockout, request
rate-limits, origin checks, request-size limits, security headers, path-traversal protection, per-user data isolation, and Supabase
or local JSON persistence.

## Features and limits

Accounts, overview dashboard (balance, Money Health score, safe-to-spend, charts), transactions with search/filter, sample payments,
income-split plans, insights, themes, and motion. Sample payments are simulations; no real money moves. Browser-only mode stores
data in that browser; server mode supports local JSON or Supabase persistence.
