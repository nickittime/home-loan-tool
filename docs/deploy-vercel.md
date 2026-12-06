# Put the demo on Vercel (protected demo)

This puts the app online as a **protected demo**: invented lenders, demo accounts, and a login wall in front
so only people you allow can open it. It is not a public launch. Real users need an email provider, a first
real admin and a legal review first (see "Before a real launch" in the README).

You need three free accounts: GitHub, Vercel and MongoDB Atlas.

## 1. Database (MongoDB Atlas)

1. Create a free cluster (M0). Pick a region in India (Mumbai) if offered.
2. Database Access: add a database user with a long password.
3. Network Access: allow access from anywhere (0.0.0.0/0). Vercel does not use fixed addresses. The database
   password is what protects it, so keep it long.
4. Connect, then Drivers: copy the connection string. Put the database name after the host, for example
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/homeloan?retryWrites=true&w=majority`

## 2. Put the code on GitHub

Create a **private** repository, then in the unzipped folder:

```bash
git init
git add .
git commit -m "Home loan MVP"
git branch -M main
git remote add origin https://github.com/YOU/REPO.git
git push -u origin main
```

`.env` is ignored by git. Never commit it.

## 3. Fill the database with demo data (once, on your computer)

```bash
npm ci
npm run seed:hosted
```

It asks for the connection string and a password for the demo accounts (16 characters or more). It adds the
invented lenders, the default rules and these accounts: `admin@demo.local`, `borrower@demo.local`,
`neem@demo.local`, `banyan@demo.local`, `teak@demo.local`, `peepal@demo.local`. All use that password.

## 4. The API project on Vercel

New Project, import the repository, then:

- Root Directory: `apps/api`
- Framework Preset: Other (the `vercel.json` in that folder sets the rest)
- Environment variables:
  - `MONGODB_URI` = the connection string from step 1
  - `APP_ORIGIN` = `https://WEB-PROJECT-NAME.vercel.app` (the web project you create next; you can come back and
    set it after step 5, then redeploy)
  - `TRUST_PROXY` = `1`
  - `ENABLE_APPLICATIONS` = `true` and `ENABLE_PARTNER_PANEL` = `true` (only if you want the apply and lender
    screens in this demo; they use invented lenders)
- Do not set `NODE_ENV`, `ALLOW_DEMO_SEED` or `SEED_PASSWORD` here.
- Deployment Protection: set to **None** for this project. The web project calls it from the server, and a
  protected API would refuse that call. The demo accounts are guarded by the long password from step 3.

Deploy, then open `https://API-PROJECT-NAME.vercel.app/api/health`. It should show `{"ok":true}`.

## 5. The web project on Vercel

New Project, import the same repository, then:

- Root Directory: `apps/web`
- Framework Preset: Next.js
- Environment variable: `API_URL` = `https://API-PROJECT-NAME.vercel.app` (no slash at the end)
- Deployment Protection: **All Deployments**, with Vercel Authentication. This is what keeps the demo private.

Deploy. Then go back to the API project, set `APP_ORIGIN` to the web project's address, and redeploy the API.

## 6. Check it

Open the web address while signed in to Vercel. Run the health check, view offers, sign in as
`borrower@demo.local`. Creating a new account will show "New sign-ups are not open yet": there is no email
provider, on purpose.

## Good to know

- Changing `API_URL` needs a redeploy of the web project, because it is read at build time.
- Rate limits are counted per running instance, so they are weaker here than on one long-running server.
- Free database tiers pause or limit usage. Fine for a demo, not for users.
- To share the demo with someone, add them to the Vercel team, or create a shareable link in the web
  project's Deployment Protection settings.
