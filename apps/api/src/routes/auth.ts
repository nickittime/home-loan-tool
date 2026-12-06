import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { actorOf, endSession, publicUser, sha256, startSession } from '../lib/auth.js';
import { audit } from '../lib/audit.js';
import { HttpError, parse } from '../lib/errors.js';
import { sendCode } from '../lib/mail.js';
import { User } from '../models.js';

export function authRouter() {
  const router = Router();
  const limiter = rateLimit({
    windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false,
    skip: () => !config.rateLimit,
    handler: (_req, _res, next) => next(new HttpError(429, 'too_many_requests', 'Too many attempts. Try again later.')),
  });

  // Failed guesses are also counted per address, so changing IP does not reset them.
  const perEmail = rateLimit({
    windowMs: 15 * 60_000, limit: 10, standardHeaders: false, legacyHeaders: false, skipSuccessfulRequests: true,
    skip: () => !config.rateLimit,
    keyGenerator: (req) => String(req.body?.email ?? '').trim().toLowerCase(),
    handler: (_req, _res, next) => next(new HttpError(429, 'too_many_requests', 'Too many attempts. Try again later.')),
  });

  const email = z.string().trim().toLowerCase().email().max(200);
  const password = z.string().min(10, 'Use at least 10 characters').max(72);

  async function issueCode(user: InstanceType<typeof User>) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    user.codeHash = sha256(code);
    user.codeExpires = new Date(Date.now() + 15 * 60_000);
    user.codeAttempts = 0;
    await user.save();
    await sendCode(user.email, code);
  }

  router.post('/register', limiter, async (req, res) => {
    const body = parse(z.object({ name: z.string().trim().min(1).max(100), email, password }).strict(), req.body);
    const passwordHash = await bcrypt.hash(body.password, 12);
    const existing = await User.findOne({ email: body.email });
    // Same answer either way, so the endpoint does not reveal who has an account.
    if (!existing) {
      await issueCode(new User({ name: body.name, email: body.email, passwordHash, role: 'user' }));
    } else if (!existing.verified) {
      existing.set({ name: body.name, passwordHash });
      await issueCode(existing);
    }
    res.status(201).json({ ok: true });
  });

  router.post('/resend', limiter, async (req, res) => {
    const body = parse(z.object({ email }).strict(), req.body);
    const user = await User.findOne({ email: body.email });
    if (user && !user.verified) await issueCode(user);
    res.json({ ok: true });
  });

  router.post('/verify', limiter, perEmail, async (req, res) => {
    const body = parse(z.object({ email, code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'), password: z.string().min(1).max(72) }).strict(), req.body);
    // Count the attempt before comparing, so parallel guesses cannot exceed the limit.
    const user = await User.findOneAndUpdate(
      { email: body.email, verified: false, codeExpires: { $gt: new Date() }, codeAttempts: { $lt: 5 } },
      { $inc: { codeAttempts: 1 } }, { new: true },
    );
    // The password must match too: otherwise someone who re-registers another person's address
    // could have that person activate an account with the attacker's password.
    if (!user || user.codeHash !== sha256(body.code) || !(await bcrypt.compare(body.password, user.passwordHash))) throw new HttpError(400, 'bad_code', 'That code is wrong or has expired');
    user.set({ verified: true, codeHash: undefined, codeExpires: undefined });
    await user.save();
    await startSession(res, user._id);
    await audit(actorOf(publicUser(user)), 'account.verified', String(user._id));
    res.json({ user: publicUser(user) });
  });

  const dummyHash = bcrypt.hashSync('not-a-real-password', 12);
  router.post('/login', limiter, perEmail, async (req, res) => {
    const body = parse(z.object({ email, password: z.string().min(1).max(72) }).strict(), req.body);
    const user = await User.findOne({ email: body.email });
    const ok = await bcrypt.compare(body.password, user?.passwordHash ?? dummyHash);
    if (!user || !ok) throw new HttpError(401, 'bad_credentials', 'Email or password is wrong');
    if (!user.verified) throw new HttpError(403, 'email_not_verified', 'Verify your email first');
    await startSession(res, user._id);
    if (user.role !== 'user') await audit(actorOf(publicUser(user)), 'staff.login', String(user._id));
    res.json({ user: publicUser(user) });
  });

  router.post('/logout', async (req, res) => {
    await endSession(req, res);
    res.status(204).end();
  });

  router.get('/me', (req, res) => { res.json({ user: req.user ?? null }); });

  return router;
}
