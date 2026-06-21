import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

const json = (message: string) => ({
  handler: (_req: unknown, res: { status: (n: number) => { json: (b: unknown) => void } }) =>
    res.status(429).json({ error: { code: 'RATE_LIMITED', message } }),
  standardHeaders: true,
  legacyHeaders: false,
});

/** General API rate limiter. */
export const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  ...json('Too many requests, please try again later'),
});

/** Stricter limiter for auth endpoints. */
export const authLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.authMax,
  ...json('Too many authentication attempts, please try again later'),
});

/** Limiter for upload endpoints. */
export const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  ...json('Too many uploads, please slow down'),
});
