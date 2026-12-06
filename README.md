# Home Loan Health Check and Marketplace (offline MVP)

Next.js web app, Express API, MongoDB, and a shared TypeScript calculation engine.
**All lenders, rates and offers are invented sample data.**

## Run it

Needs Node.js 20.19 or newer (22 recommended).

```bash
npm ci
npm run setup   # creates .env, builds the engine, downloads MongoDB once
npm run dev     # database, API (:4000) and web (:3000)
```

Open http://localhost:3000.

The first `npm install` and `npm run setup` need internet. After that everything runs on your machine with no
outside service. Data is kept in `.data/db`.

## Demo accounts (local only)

Password: the value of `SEED_PASSWORD` in `.env`.

| Role | Email |
| --- | --- |
| Admin | admin@demo.local |
| Borrower | borrower@demo.local |
| Lender (partner) | neem@demo.local, banyan@demo.local, teak@demo.local, peepal@demo.local |

New sign-ups need a 6-digit code. Offline there is no email: the code is printed in the terminal and written to
`apps/api/data/outbox.log`.

## Try the whole flow

1. Run the health check at `/check` without signing in.
2. Go to the offers page, sign in as the borrower and apply to a lender.
3. Sign in as that lender, then issue a pre-approval.
4. Sign back in as the borrower: the pre-approval appears on the dashboard.
5. Sign in as admin: audit log, rates, rules, waitlist and usage.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Engine tests and API tests (starts a temporary MongoDB) |
| `npm run typecheck` | Type checks all packages |
| `npm run build` | Production build |

## Layout

```
packages/engine   calculations, eligibility, offer matching (runs in browser and server)
apps/api          Express + Mongoose API (docs/api.md)
apps/web          Next.js app
scripts           local setup and run
docs              API contract and research notes
```

## Rules this code keeps

- The health check and offer matching run in the browser. Loan details reach the server only when a signed-in
  borrower saves a check or applies.
- The platform's own results are estimates. "Pre-approved" appears only when a lender account issues it.
- Offers are ranked by APR. Commission is not an input.
- In production, applications and the partner panel are off unless switched on (`ENABLE_APPLICATIONS`,
  `ENABLE_PARTNER_PANEL`). Switch them on only with a signed partner and a legal view.

## Hosting

A protected demo on Vercel and Atlas: see `docs/deploy-vercel.md`.

## Before a real launch (not done yet)

- Do not set `NODE_ENV=development` on a host. Without it the API runs in production mode.
- Hosted demo data is blocked unless `ALLOW_DEMO_SEED=true` is set on the seeding run only, never on the host.
- Set `TRUST_PROXY` to the number of proxies in front of the API, or all visitors share one rate limit.
- Email provider: in production, sign-up fails until one is added (`apps/api/src/lib/mail.ts`).
- MongoDB Atlas in an Indian region; web app and API on Vercel as two projects. Supabase is not used, because it
  is Postgres and the standard stack is MongoDB.
- First admin account (demo seeding is blocked in production).
- Rate limits shared across instances, backups, monitoring.
- Legal review: lending service provider rules, DPDP, and how long consent records are kept.
- Automatic deletion of unconverted applications after 90 days.

## Known gaps

- Engine cases are the PRD's worked examples and edge cases, not the planned 300 spreadsheet cases.
- No password reset.
- Waitlist joining and leaving is not confirmed by email, so anyone can add or remove an address.
- The 3D scroll story on the home page needs WebGL; without it a flat block picture is shown.
- No service worker, so the web app itself does not work with the local server stopped.
