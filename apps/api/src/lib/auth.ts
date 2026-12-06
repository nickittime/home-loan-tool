import { createHash, randomBytes } from 'node:crypto';
import type { Request, RequestHandler, Response } from 'express';
import { config } from '../config.js';
import { Session, User } from '../models.js';
import { HttpError } from './errors.js';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin' | 'partner';
  partnerId?: string;
  partnerName?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request { user?: AuthUser }
  }
}

export const COOKIE = 'hl_session';
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export const publicUser = (u: any): AuthUser => ({
  id: String(u._id), email: u.email, name: u.name, role: u.role,
  ...(u.partnerId ? { partnerId: u.partnerId, partnerName: u.partnerName } : {}),
});

export const actorOf = (u: AuthUser) => (u.role === 'user' ? `user:${u.id}` : `${u.role}:${u.email}`);

const cookieOptions = () => ({ httpOnly: true, sameSite: 'lax' as const, secure: config.production, path: '/' });

export async function startSession(res: Response, userId: unknown): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const maxAge = config.sessionDays * 86_400_000;
  await Session.create({ tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + maxAge) });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge });
}

export async function endSession(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[COOKIE];
  if (typeof token === 'string') await Session.deleteOne({ tokenHash: sha256(token) });
  res.clearCookie(COOKIE, cookieOptions());
}

export const loadUser: RequestHandler = async (req, _res, next) => {
  const token = req.cookies?.[COOKIE];
  if (typeof token === 'string') {
    const session = await Session.findOne({ tokenHash: sha256(token), expiresAt: { $gt: new Date() } }).lean();
    const user = session ? await User.findById(session.userId).lean() : null;
    if (user?.verified) req.user = publicUser(user);
  }
  next();
};

export const requireRole = (role: AuthUser['role']): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'not_signed_in', 'Please sign in'));
  if (req.user.role !== role) return next(new HttpError(403, 'forbidden', 'You do not have access to this'));
  next();
};
