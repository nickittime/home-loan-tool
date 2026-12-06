import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { actorOf, requireRole } from '../lib/auth.js';
import { audit } from '../lib/audit.js';
import { HttpError, parse } from '../lib/errors.js';
import { partnerView } from '../lib/views.js';
import { Application } from '../models.js';

export const partnerRouter = Router();
// When the panel is off the routes answer "not found", as if they did not exist.
partnerRouter.use((_req, _res, next) => next(config.features.partnerPanel ? undefined : new HttpError(404, 'not_found', 'Not found')));
partnerRouter.use(requireRole('partner'));
// Without a lender id a query would not be limited to one lender, so refuse the account.
partnerRouter.use((req, _res, next) => next(req.user!.partnerId ? undefined : new HttpError(403, 'forbidden', 'You do not have access to this')));

partnerRouter.get('/applications', async (req, res) => {
  const list = await Application.find({ lenderId: req.user!.partnerId, status: { $ne: 'withdrawn' } }).sort({ createdAt: -1 }).lean();
  await audit(actorOf(req.user!), 'partner.viewed_applications', `${list.length} records`);
  res.json({ applications: list.map(partnerView) });
});

/** Changes only this lender's own, still-open applications. */
async function transition(id: string, lenderId: string | undefined, update: Record<string, unknown>) {
  const application = await Application.findOneAndUpdate(
    { _id: id, lenderId, status: { $in: ['submitted', 'contacted'] } }, { $set: update }, { new: true },
  );
  if (!application) throw new HttpError(404, 'not_found', 'No open application with that id');
  return application;
}

partnerRouter.patch('/applications/:id', async (req, res) => {
  const body = parse(z.object({ status: z.enum(['contacted', 'declined']) }).strict(), req.body);
  const application = await transition(req.params.id!, req.user!.partnerId, { status: body.status });
  await audit(actorOf(req.user!), `application.${body.status}`, String(application._id));
  res.json({ application: partnerView(application) });
});

partnerRouter.post('/applications/:id/pre-approval', async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const body = parse(z.object({
    amount: z.number().positive().max(1_000_000_000),
    rate: z.number().min(0.1).max(30),
    tenureMonths: z.number().int().min(12).max(480),
    validUntil: z.iso.date().refine((d) => d > today, 'Must be a future date'),
    reference: z.string().trim().min(3).max(60),
  }).strict(), req.body);
  const preApproval = { ...body, issuedAt: new Date().toISOString(), lenderName: req.user!.partnerName };
  const application = await transition(req.params.id!, req.user!.partnerId, { status: 'pre_approved', preApproval });
  await audit(actorOf(req.user!), 'application.pre_approval_issued', String(application._id));
  res.json({ application: partnerView(application) });
});
