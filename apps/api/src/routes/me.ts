import { assessLoan, matchOffers } from '@hl/engine';
import { Router } from 'express';
import { z } from 'zod';
import { config, consent } from '../config.js';
import { actorOf, endSession, requireRole } from '../lib/auth.js';
import { audit } from '../lib/audit.js';
import { currentProducts, currentRules, rateVersionOf } from '../lib/data.js';
import { HttpError, parse } from '../lib/errors.js';
import { healthInput, offerRequest } from '../lib/schemas.js';
import { applicationView, checkView } from '../lib/views.js';
import { Application, ConsentRecord, SavedCheck, Session, User, Waitlist } from '../models.js';

export const meRouter = Router();
meRouter.use(requireRole('user'));

meRouter.get('/checks', async (req, res) => {
  const checks = await SavedCheck.find({ userId: req.user!.id }).sort({ createdAt: -1 }).lean();
  res.json({ checks: checks.map(checkView) });
});

meRouter.post('/checks', async (req, res) => {
  const body = parse(z.object({ label: z.string().trim().max(80).optional(), input: healthInput }).strict(), req.body);
  if ((await SavedCheck.countDocuments({ userId: req.user!.id })) >= 50) {
    throw new HttpError(409, 'limit_reached', 'Delete an older check before saving another');
  }
  const [rules, products] = await Promise.all([currentRules(), currentProducts()]);
  const check = await SavedCheck.create({
    userId: req.user!.id,
    label: body.label || `Check on ${new Date().toISOString().slice(0, 10)}`,
    input: body.input,
    result: assessLoan(body.input, rules), // recomputed here; a client-sent result is never trusted
    rateVersion: rateVersionOf(products),
  });
  res.status(201).json({ check: checkView(check) });
});

meRouter.delete('/checks/:id', async (req, res) => {
  const { deletedCount } = await SavedCheck.deleteOne({ _id: req.params.id, userId: req.user!.id });
  if (!deletedCount) throw new HttpError(404, 'not_found', 'Not found');
  res.status(204).end();
});

meRouter.get('/applications', async (req, res) => {
  const list = await Application.find({ userId: req.user!.id }).sort({ createdAt: -1 }).lean();
  res.json({ applications: list.map(applicationView) });
});

meRouter.post('/applications', async (req, res) => {
  if (!config.features.applications) throw new HttpError(403, 'applications_disabled', 'Applications are not open yet');
  const body = parse(z.object({
    productId: z.string().max(80),
    request: offerRequest,
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
    city: z.string().trim().min(2).max(60),
    consent: z.literal(true, { error: 'Consent is required' }),
  }).strict(), req.body);
  const [rules, products] = await Promise.all([currentRules(), currentProducts()]);
  const offer = matchOffers(body.request, products, rules).offers.find((o) => o.productId === body.productId);
  if (!offer) throw new HttpError(422, 'not_eligible', 'This lender does not match these details');
  if (await Application.exists({ userId: req.user!.id, productId: body.productId, status: { $ne: 'withdrawn' } })) {
    throw new HttpError(409, 'already_applied', 'You have already applied for this offer');
  }
  const application = await Application.create({
    userId: req.user!.id, productId: offer.productId, lenderId: offer.lenderId, lenderName: offer.lenderName,
    purpose: body.request.purpose, amount: offer.amount, tenureMonths: offer.tenureMonths,
    estimate: { rate: offer.rate, apr: offer.apr, emi: offer.emi, fees: offer.fees },
    request: body.request, applicantName: req.user!.name, phone: body.phone, city: body.city,
    consentVersion: consent.version,
  });
  await ConsentRecord.create({
    userId: req.user!.id, applicationId: application._id, purpose: 'share_with_lender', textVersion: consent.version,
    text: consent.application.replace('{lender}', offer.lenderName), grantedAt: new Date(),
  });
  await audit(actorOf(req.user!), 'consent.granted', String(application._id));
  res.status(201).json({ application: applicationView(application) });
});

async function withdraw(applicationId: unknown) {
  await ConsentRecord.updateMany({ applicationId, withdrawnAt: null }, { withdrawnAt: new Date() });
}

meRouter.post('/applications/:id/withdraw', async (req, res) => {
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!.id, status: { $ne: 'withdrawn' } },
    { $set: { status: 'withdrawn' }, $unset: { phone: 1, city: 1, applicantName: 1, request: 1, preApproval: 1 } },
    { new: true },
  );
  if (!application) throw new HttpError(404, 'not_found', 'Not found');
  await withdraw(application._id);
  await audit(actorOf(req.user!), 'consent.withdrawn', String(application._id));
  res.json({ application: applicationView(application) });
});

meRouter.delete('/', async (req, res) => {
  const userId = req.user!.id;
  const applications = await Application.find({ userId }).select('_id').lean();
  await Promise.all(applications.map((a) => withdraw(a._id)));
  await Promise.all([
    Application.deleteMany({ userId }),
    SavedCheck.deleteMany({ userId }),
    Waitlist.deleteOne({ email: req.user!.email }),
  ]);
  await audit(actorOf(req.user!), 'account.deleted', userId);
  await endSession(req, res);
  await Session.deleteMany({ userId });
  await User.deleteOne({ _id: userId });
  res.status(204).end();
});
