import { Router } from 'express';
import { z } from 'zod';
import { config, consent } from '../config.js';
import { currentProducts, currentRules, rateVersionOf } from '../lib/data.js';
import { parse } from '../lib/errors.js';
import { UsageEvent, Waitlist } from '../models.js';

export const publicRouter = Router();

publicRouter.get('/health', (_req, res) => { res.json({ ok: true }); });

publicRouter.get('/config', async (_req, res) => {
  const [rules, products] = await Promise.all([currentRules(), currentProducts()]);
  res.json({ rules, products, rateVersion: rateVersionOf(products), features: config.features, demoData: config.demoData, consent });
});

const event = z.object({
  name: z.enum(['check_started', 'check_finished', 'offers_viewed', 'summary_downloaded', 'waitlist_joined']),
  resultState: z.enum(['need_more_info', 'ask_lender_first', 'switch_unlikely', 'stay', 'marginal', 'switch_worth_exploring']).optional(),
  savingsBand: z.enum(['none', 'under_50k', '50k_to_1l', '1l_plus']).nullish(),
  breakEvenBand: z.enum(['up_to_24', '25_to_60', 'over_60_or_never']).nullish(),
  survey: z.object({ knowsSpread: z.boolean(), knowsMonthsLeft: z.boolean(), askedReprice: z.boolean() }).partial().strict().optional(),
}).strict(); // strict: loan figures cannot ride along on an event

publicRouter.post('/events', async (req, res) => {
  const body = parse(event, req.body);
  await UsageEvent.create({ ...body, day: new Date().toISOString().slice(0, 10) });
  res.status(204).end();
});

const email = z.string().trim().toLowerCase().email().max(200);

publicRouter.post('/waitlist', async (req, res) => {
  const body = parse(z.object({ email, consent: z.literal(true) }).strict(), req.body);
  await Waitlist.updateOne({ email: body.email }, { $setOnInsert: { email: body.email, consentVersion: consent.version } }, { upsert: true });
  res.status(201).json({ ok: true });
});

publicRouter.delete('/waitlist', async (req, res) => {
  const body = parse(z.object({ email }).strict(), req.body);
  await Waitlist.deleteOne({ email: body.email });
  res.json({ ok: true });
});
