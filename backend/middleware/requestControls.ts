import type { NextFunction, Request, Response } from 'express';

type Attempt = {
  count: number;
  resetAt: number;
};

export const createBoundedRateLimiter = ({
  windowMs,
  limit,
  maxEntries = 5_000,
}: {
  windowMs: number;
  limit: number;
  maxEntries?: number;
}) => {
  const attempts = new Map<string, Attempt>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const entry = attempts.get(key);

    if (!entry || entry.resetAt <= now) {
      if (attempts.size >= maxEntries) {
        const oldestKey = attempts.keys().next().value;
        if (oldestKey) attempts.delete(oldestKey);
      }
      attempts.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (entry.count >= limit) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000).toString());
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return;
    }

    entry.count += 1;
    next();
  };
};

export const createUploadConcurrencyLimiter = (
  maxConcurrent = 2
) => {
  let active = 0;

  return (_req: Request, res: Response, next: NextFunction) => {
    if (active >= maxConcurrent) {
      res.status(429).json({ error: 'Upload capacity reached. Please try again shortly.' });
      return;
    }

    active += 1;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      active -= 1;
    };
    res.once('finish', release);
    res.once('close', release);
    next();
  };
};
