import { Router } from 'express';
import { z } from 'zod';
import { actorOf, requireRole } from '../lib/auth.js';
import { audit, verifyChain } from '../lib/audit.js';
import { currentProducts, currentRules } from '../lib/data.js';
import { HttpError, parse } from '../lib/errors.js';
import * as schemas from '../lib/schemas.js';
import { applicationView } from '../lib/views.js';
import { Application, AuditEntry, Product, RuleVersion, SavedCheck, UsageEvent, User, Waitlist } from '../models.js';

export const adminRouter = Router();
adminRouter.use(requireRole('admin'));

adminRouter.get('/overview', async (_req, res) => {
  const [users, checks, applications, waitlist, events] = await Promise.all([
    User.countDocuments({ role: 'user' }), SavedCheck.countDocuments(), Application.countDocuments(), Waitlist.countDocuments(),
    UsageEvent.aggregate([{ $group: { _id: '$name', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
  ]);
  const survey = await Promise.all(['knowsSpread', 'knowsMonthsLeft', 'askedReprice'].map(async (question) => ({
    question,
    yes: await UsageEvent.countDocuments({ [`survey.${question}`]: true }),
    no: await UsageEvent.countDocuments({ [`survey.${question}`]: false }),
  })));
  res.json({ counts: { users, checks, applications, waitlist }, events: events.map((e) => ({ name: e._id, count: e.count })), survey });
});

adminRouter.get('/products', async (_req, res) => { res.json({ products: await currentProducts() }); });

adminRouter.put('/products/:id', async (req, res) => {
  const product = parse(schemas.lenderProduct, req.body);
  const doc = await Product.findOne({ pid: req.params.id });
  if (!doc) throw new HttpError(404, 'not_found', 'No such product');
  const before = doc.data as { id: string; lenderId: string; purpose: string };
  if (product.id !== before.id || product.lenderId !== before.lenderId || product.purpose !== before.purpose) {
    throw new HttpError(400, 'immutable_field', 'Product id, lender and purpose cannot change');
  }
  doc.set('data', product);
  doc.markModified('data');
  await doc.save();
  await audit(actorOf(req.user!), 'product.published', product.id);
  res.json({ product });
});

adminRouter.get('/rules', async (_req, res) => {
  const history = await RuleVersion.find().sort({ createdAt: -1 }).lean();
  res.json({ rules: await currentRules(), history: history.map((h: any) => ({ version: h.version, createdAt: h.createdAt })) });
});

adminRouter.post('/rules', async (req, res) => {
  const { rules } = parse(z.object({ rules: schemas.rules }).strict(), req.body);
  await RuleVersion.create({ version: rules.version, rules });
  await audit(actorOf(req.user!), 'rules.published', rules.version);
  res.status(201).json({ rules });
});

adminRouter.get('/waitlist', async (_req, res) => {
  const entries = await Waitlist.find().sort({ createdAt: -1 }).lean();
  res.json({ entries: entries.map((e: any) => ({ email: e.email, createdAt: e.createdAt, consentVersion: e.consentVersion })) });
});

adminRouter.get('/users', async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  res.json({ users: users.map((u: any) => ({ id: String(u._id), email: u.email, name: u.name, role: u.role, verified: u.verified, createdAt: u.createdAt })) });
});

adminRouter.get('/applications', async (_req, res) => {
  const list = await Application.find().sort({ createdAt: -1 }).lean();
  res.json({ applications: list.map(applicationView) });
});

adminRouter.get('/audit', async (_req, res) => {
  const entries = await AuditEntry.find().sort({ seq: -1 }).limit(200).lean();
  res.json({
    entries: entries.map((e) => ({ seq: e.seq, at: e.at, actor: e.actor, action: e.action, target: e.target, hash: e.hash })),
    chainValid: await verifyChain(),
  });
});
