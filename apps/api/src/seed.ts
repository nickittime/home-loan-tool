import { DEFAULT_RULES, DEMO_PRODUCTS } from '@hl/engine';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { Product, RuleVersion, User } from './models.js';

/** Idempotent. Adds invented lenders, the default rules and demo accounts. In production only with ALLOW_DEMO_SEED=true. */
export async function seed(password = process.env.SEED_PASSWORD): Promise<void> {
  if (config.production && !config.allowDemoSeed) throw new Error('Demo data must not be seeded in production');
  if (config.production && (password ?? '').length < 16) {
    throw new Error('A hosted demo needs SEED_PASSWORD of at least 16 characters, because anyone who finds the API can try it');
  }
  for (const product of DEMO_PRODUCTS) {
    await Product.updateOne({ pid: product.id }, { $setOnInsert: { pid: product.id, data: product } }, { upsert: true });
  }
  if (!(await RuleVersion.exists({}))) await RuleVersion.create({ version: DEFAULT_RULES.version, rules: DEFAULT_RULES });
  if (!password) {
    console.log('SEED_PASSWORD is not set, so no demo accounts were created.');
    return;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const lenders = [...new Map(DEMO_PRODUCTS.map((p) => [p.lenderId, p.lenderName]))];
  const accounts = [
    { email: 'admin@demo.local', name: 'Demo Admin', role: 'admin' },
    { email: 'borrower@demo.local', name: 'Demo Borrower', role: 'user' },
    ...lenders.map(([id, name]) => ({ email: `${id}@demo.local`, name: `${name} staff`, role: 'partner', partnerId: id, partnerName: name })),
  ];
  for (const account of accounts) {
    await User.updateOne({ email: account.email }, { $setOnInsert: { ...account, passwordHash, verified: true } }, { upsert: true });
  }
}
