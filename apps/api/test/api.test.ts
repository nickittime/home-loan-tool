import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const PASSWORD = 'Test-only-password-1';
let mongo: MongoMemoryServer;
let mongoose: typeof import('mongoose').default;
let app: import('express').Express;
let outbox: string;

const input = {
  balance: 4_000_000, currentRate: 9, monthsLeft: 180, targetRate: 7.75, propertyValue: 6_500_000,
  netMonthlyIncome: 150_000, otherEmis: 0, age: 38, creditBand: '750+', emisPaid: 36, missedPayments12m: 0,
  costs: { processingFee: 0, legal: 30_000, valuation: 0, stampDuty: 0, foreclosure: 0 },
};
const offerReq = {
  purpose: 'balance_transfer', amount: 4_000_000, tenureMonths: 180, propertyValue: 6_500_000,
  netMonthlyIncome: 150_000, otherEmis: 0, age: 38, creditBand: '750+',
};

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  outbox = join(await mkdtemp(join(tmpdir(), 'hl-')), 'outbox.log');
  process.env.OUTBOX_FILE = outbox;
  process.env.RATE_LIMIT = 'off';
  mongoose = (await import('mongoose')).default;
  await mongoose.connect(mongo.getUri());
  const { createApp } = await import('../src/app.js');
  const { seed } = await import('../src/seed.js');
  await mongoose.syncIndexes();
  await seed(PASSWORD);
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function signIn(email: string) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return agent;
}

async function register(email: string) {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ name: 'Asha Test', email, password: PASSWORD }).expect(201);
  const log = await readFile(outbox, 'utf8');
  const code = [...log.matchAll(new RegExp(`for ${email}: (\\d{6})`, 'g'))].at(-1)![1]!;
  return { agent, code };
}

describe('public', () => {
  it('serves config with demo lenders', async () => {
    const res = await request(app).get('/api/config').expect(200);
    expect(res.body.products).toHaveLength(8);
    expect(res.body.demoData).toBe(true);
  });
  it('rejects loan figures on anonymous events', async () => {
    await request(app).post('/api/events').send({ name: 'check_finished', balance: 1 }).expect(400);
    await request(app).post('/api/events').send({ name: 'check_finished', survey: { askedReprice: false } }).expect(204);
  });
  it('requires consent for the waitlist', async () => {
    await request(app).post('/api/waitlist').send({ email: 'a@b.co', consent: false }).expect(400);
    await request(app).post('/api/waitlist').send({ email: 'a@b.co', consent: true }).expect(201);
  });
  it('uses one error format without stack traces', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad').expect(400);
    expect(res.body.error.code).toBe('bad_request');
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js/);
    await request(app).get('/api/nope').expect(404);
  });
  it('blocks a foreign origin and non-JSON writes', async () => {
    await request(app).post('/api/waitlist').set('Origin', 'https://evil.example').send({ email: 'a@b.co', consent: true }).expect(403);
    await request(app).post('/api/waitlist').type('form').send('email=a@b.co').expect(415);
  });
});

describe('accounts and access', () => {
  it('needs the emailed code and the password to verify', async () => {
    const { agent, code } = await register('asha@example.test');
    await agent.post('/api/auth/login').send({ email: 'asha@example.test', password: PASSWORD }).expect(403);
    await agent.post('/api/auth/verify').send({ email: 'asha@example.test', code, password: 'wrong-password' }).expect(400);
    await agent.post('/api/auth/verify').send({ email: 'asha@example.test', code, password: PASSWORD }).expect(200);
    expect((await agent.get('/api/auth/me')).body.user.role).toBe('user');
  });
  it('locks a code after five wrong tries', async () => {
    const { agent, code } = await register('lock@example.test');
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) await agent.post('/api/auth/verify').send({ email: 'lock@example.test', code: wrong, password: PASSWORD }).expect(400);
    await agent.post('/api/auth/verify').send({ email: 'lock@example.test', code, password: PASSWORD }).expect(400);
  });
  it('keeps roles apart', async () => {
    const user = await signIn('borrower@demo.local');
    await user.get('/api/admin/users').expect(403);
    await user.get('/api/partner/applications').expect(403);
    await request(app).get('/api/me/checks').expect(401);
  });
  it('never lets one borrower touch another borrower\'s check', async () => {
    const owner = await signIn('borrower@demo.local');
    const saved = await owner.post('/api/me/checks').send({ input }).expect(201);
    expect(saved.body.check.result.state).toBe('switch_worth_exploring');
    const { agent, code } = await register('other@example.test');
    await agent.post('/api/auth/verify').send({ email: 'other@example.test', code, password: PASSWORD }).expect(200);
    expect((await agent.get('/api/me/checks')).body.checks).toHaveLength(0);
    await agent.delete(`/api/me/checks/${saved.body.check.id}`).expect(404);
    await owner.delete(`/api/me/checks/${saved.body.check.id}`).expect(204);
  });
});

describe('marketplace flow', () => {
  it('runs consent, lender pre-approval and withdrawal end to end', async () => {
    const user = await signIn('borrower@demo.local');
    const body = { productId: 'neem-balance_transfer', request: offerReq, phone: '9000000000', city: 'Pune' };
    await user.post('/api/me/applications').send({ ...body, consent: false }).expect(400);
    await user.post('/api/me/applications').send({ ...body, request: { ...offerReq, creditBand: 'below-700' }, consent: true }).expect(422);
    const made = await user.post('/api/me/applications').send({ ...body, consent: true }).expect(201);
    const id = made.body.application.id;
    expect(made.body.application.preApproval).toBeUndefined();
    await user.post('/api/me/applications').send({ ...body, consent: true }).expect(409);

    const otherLender = await signIn('teak@demo.local');
    expect((await otherLender.get('/api/partner/applications')).body.applications).toHaveLength(0);
    await otherLender.patch(`/api/partner/applications/${id}`).send({ status: 'declined' }).expect(404);

    const lender = await signIn('neem@demo.local');
    expect((await lender.get('/api/partner/applications')).body.applications[0].phone).toBe('9000000000');
    const offer = { amount: 3_900_000, rate: 7.9, tenureMonths: 180, validUntil: '2099-01-31', reference: 'NEEM-001' };
    await lender.post(`/api/partner/applications/${id}/pre-approval`).send({ ...offer, validUntil: '2000-01-01' }).expect(400);
    await lender.post(`/api/partner/applications/${id}/pre-approval`).send(offer).expect(200);

    const mine = (await user.get('/api/me/applications')).body.applications[0];
    expect(mine.status).toBe('pre_approved');
    expect(mine.preApproval.lenderName).toBe('Neem Bank (demo)');

    await user.post(`/api/me/applications/${id}/withdraw`).expect(200);
    expect((await lender.get('/api/partner/applications')).body.applications).toHaveLength(0);
    const stored = await mongoose.connection.collection('applications').findOne({});
    expect(stored!.phone).toBeUndefined();
  });
});

describe('admin', () => {
  it('publishes versions and keeps a tamper-evident audit log', async () => {
    const admin = await signIn('admin@demo.local');
    const product = (await admin.get('/api/admin/products')).body.products[0];
    await admin.put(`/api/admin/products/${product.id}`).send({ ...product, processingFeePct: 0.4 }).expect(200);
    await admin.put(`/api/admin/products/${product.id}`).send({ ...product, lenderId: 'x' }).expect(400);
    const { rules } = (await admin.get('/api/admin/rules')).body;
    await admin.post('/api/admin/rules').send({ rules }).expect(409);
    await admin.post('/api/admin/rules').send({ rules: { ...rules, version: 'v2' } }).expect(201);
    const log = (await admin.get('/api/admin/audit')).body;
    expect(log.chainValid).toBe(true);
    expect(log.entries.map((e: { action: string }) => e.action)).toContain('product.published');
    await mongoose.connection.collection('auditentries').updateOne({ seq: 1 }, { $set: { action: 'edited' } });
    expect((await admin.get('/api/admin/audit')).body.chainValid).toBe(false);
  });
});

describe('deleting an account', () => {
  it('removes the borrower and their data', async () => {
    const { agent, code } = await register('bye@example.test');
    await agent.post('/api/auth/verify').send({ email: 'bye@example.test', code, password: PASSWORD }).expect(200);
    await agent.post('/api/me/checks').send({ input }).expect(201);
    await agent.delete('/api/me').expect(204);
    expect(await mongoose.connection.collection('users').findOne({ email: 'bye@example.test' })).toBeNull();
    expect(await mongoose.connection.collection('savedchecks').countDocuments()).toBe(0);
  });
});
