// Safe by default: anything not explicitly marked as development or test is treated as production.
const production = !['development', 'test'].includes(process.env.NODE_ENV ?? '');
// Features that pass borrower details to a lender stay off in production unless switched on deliberately.
const flag = (name: string) => (process.env[name] ? process.env[name] === 'true' : !production);

export const config = {
  production,
  port: Number(process.env.PORT ?? 4000),
  // Local runs listen on this machine only.
  host: process.env.HOST ?? (production ? '0.0.0.0' : '127.0.0.1'),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/homeloan',
  origins: (process.env.APP_ORIGIN ?? 'http://localhost:3000,http://127.0.0.1:3000').split(',').map((s) => s.trim()),
  outboxFile: process.env.OUTBOX_FILE ?? 'data/outbox.log',
  sessionDays: 7,
  // Number of proxy hops in front of the API when they are not on this machine.
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : 'loopback',
  features: { applications: flag('ENABLE_APPLICATIONS'), partnerPanel: flag('ENABLE_PARTNER_PANEL') },
  demoData: process.env.DEMO_DATA !== 'false',
  // Hosted demo only: lets the seed command run on a host. Use it behind a login wall, never for real users.
  allowDemoSeed: process.env.ALLOW_DEMO_SEED === 'true',
  rateLimit: process.env.RATE_LIMIT !== 'off',
};

export const consent = {
  version: '2026-12-05.2',
  application:
    'I agree that {lender} may receive my name, phone number, city, loan amount and tenure, property value, monthly income, other EMIs, age, credit score band and this estimate, and contact me about this application. I can withdraw this at any time.',
  waitlist: 'Email me when new features launch. I can ask for my email to be deleted.',
};
