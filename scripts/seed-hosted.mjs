// Fills a hosted MongoDB (for example Atlas) with the invented demo lenders, rules and demo accounts.
// Run it on your own computer, once. Nothing here is stored: the values live only in this process.
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const rl = createInterface({ input: process.stdin, output: process.stdout });
console.log('This adds INVENTED demo data to the database you name. Use it only for a protected demo site.\n');
const uri = (await rl.question('MongoDB connection string (mongodb+srv://..., with /homeloan before the ?): ')).trim();
const password = (await rl.question('Password for the demo accounts (at least 16 characters, not used anywhere else): ')).trim();
rl.close();

if (!/^mongodb(\+srv)?:\/\//.test(uri)) throw new Error('That does not look like a MongoDB connection string.');
if (!/\/[A-Za-z0-9_-]+(\?|$)/.test(uri.replace(/^mongodb(\+srv)?:\/\/[^/]*/, ''))) {
  throw new Error('Add the database name after the host, for example .../homeloan?retryWrites=true');
}
if (password.length < 16) throw new Error('Use at least 16 characters.');

const env = { ...process.env, MONGODB_URI: uri, SEED_PASSWORD: password, ALLOW_DEMO_SEED: 'true' };
delete env.NODE_ENV; // hosted mode on purpose
const run = (cmd) => {
  const r = spawnSync(cmd, { env, stdio: 'inherit', shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
run('npm run build -w @hl/engine');
run('npm run build -w @hl/api');
run('node apps/api/dist/seed-cli.js');
console.log('\nDone. Demo accounts: admin@demo.local, borrower@demo.local, neem@demo.local, banyan@demo.local, teak@demo.local, peepal@demo.local');
console.log('They all use the password you just typed.');
