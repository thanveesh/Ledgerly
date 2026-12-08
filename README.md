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

Set MongoDB values in `backend/.env` before starting if you want MongoDB storage. The app serves the website at
**http://localhost:3000**. To stop it, press **Ctrl+C** in the terminal.

Run the server integration checks from the project directory with `npm test`.

### MongoDB Atlas setup

1. Create a MongoDB Atlas database user with `readWrite` access to your Ledgerly database.
2. Allow your computer/server IP in Atlas **Network Access**.
3. In `backend/.env`, set:

   ```dotenv
   MONGODB_URI=mongodb+srv://<database-user>:<encoded-password>@<cluster-host>/?retryWrites=true&w=majority
   MONGODB_DB=ledgerly
   ```

   Replace the placeholders with your Atlas values. URL-encode special characters in the username or password. Keep this file
   private; `.env` is ignored by Git. **Do not paste database credentials into chat or commit them.**
4. Start the server. If the selected MongoDB database is empty and `database/data/db.json` contains data, Ledgerly imports that data
   once. MongoDB is then the source of truth.

MongoDB mode performs record-level reads and writes and reuses a MongoDB client within each warm server process. The JSON-file
adapter is for local development only; it is not suitable for serverless or multi-instance production deployments.
`MONGODB_URI` is required when `NODE_ENV=production`.

### Authentication behavior

Sign in and sign up use a username/email and password. Users can change their password while signed in from **Account → Security**.
Keep your password safe; recovery is not available. Optional Resend settings send a notification when a signed-in user changes
their password. They are not needed to run the app.

## Run without the server

Open `frontend/index.html` in a browser to use browser-local storage. This mode does not connect to MongoDB or sync data with the server.

## Deploy

### Vercel

Ledgerly deploys as two Vercel services in one project: the static frontend (`Ledgerly`, rooted at `frontend/`) and the Node.js
backend (`backend`, rooted at the repository root). `vercel.json` routes `/api/*` to the backend and all other paths to the
frontend. The frontend calls the API through same-origin `/api/*` URLs, so no internal service binding is needed. MongoDB is
required in production; the local JSON fallback is rejected when `NODE_ENV=production`.

1. Import the repository into Vercel with the repository root as the project root.
2. Configure the environment variables listed below for each deployment environment. Do not upload `.env` files.
3. Configure Atlas Network Access for the Vercel deployment's outbound connectivity. Prefer a static outbound IP or private
   networking option supported by your plan; do not allow access from every IP.
4. Deploy. Production cookies are marked `Secure`.

Set these variables in Vercel **Production**, **Preview**, and **Development** as applicable:

| Variable | Required | Notes |
|---|---|---|
| `MONGODB_URI` | Yes | Secret connection URI. Use a least-privilege database user; never use a public-prefixed variable. |
| `MONGODB_DB` | Yes | Database name, normally `ledgerly`. Use a separate non-production database for previews. |
| `MONGODB_COLLECTION_PREFIX` | No | Defaults to `ledgerly_`; keep the same value for existing data. |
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

The app can also run on a Node host or in the included Dockerfile. Configure `MONGODB_URI` and `MONGODB_DB` in the host's
environment, serve over HTTPS, and use a least-privilege MongoDB user with restricted network access.

## Project structure

```
frontend/                                 HTML, CSS, and browser JavaScript source
backend/                                  Node API, environment config, persistence, services, and tests
backend/config/                           Environment loading and runtime settings
backend/database/                         MongoDB/JSON persistence adapter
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
rate-limits, origin checks, request-size limits, security headers, path-traversal protection, per-user data isolation, and MongoDB
or local JSON persistence.

## Features and limits

Accounts, overview dashboard (balance, Money Health score, safe-to-spend, charts), transactions with search/filter, sample payments,
income-split plans, insights, themes, and motion. Sample payments are simulations; no real money moves. Browser-only mode stores
data in that browser; server mode supports local JSON or MongoDB persistence.
