import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { loadUser } from './lib/auth.js';
import { errorHandler, HttpError, notFound } from './lib/errors.js';
import { adminRouter } from './routes/admin.js';
import { authRouter } from './routes/auth.js';
import { meRouter } from './routes/me.js';
import { partnerRouter } from './routes/partner.js';
import { publicRouter } from './routes/public.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(helmet());
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());

  // Cross-site request protection: known origin, and JSON bodies only.
  app.use((req, _res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.get('origin');
    if (origin && !config.origins.includes(origin)) return next(new HttpError(403, 'bad_origin', 'Request origin not allowed'));
    const hasBody = Number(req.get('content-length') ?? 0) > 0 || req.get('transfer-encoding');
    if (hasBody && !req.is('application/json')) return next(new HttpError(415, 'json_only', 'Send JSON'));
    next();
  });

  const publicWrites = rateLimit({
    windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false,
    skip: (req) => !config.rateLimit || req.method === 'GET',
    handler: (_req, _res, next) => next(new HttpError(429, 'too_many_requests', 'Too many requests. Slow down.')),
  });

  app.use('/api', publicWrites, loadUser);
  app.use('/api', publicRouter);
  app.use('/api/auth', authRouter());
  app.use('/api/me', meRouter);
  app.use('/api/partner', partnerRouter);
  app.use('/api/admin', adminRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
