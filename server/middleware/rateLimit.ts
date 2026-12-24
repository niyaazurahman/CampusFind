import { Request, Response, NextFunction } from 'express';

interface RateRecord {
  count: number;
  resetAt: number;
}

const hits = new Map<string, RateRecord>();

// Clean up expired buckets every 5 minutes without keeping the process alive.
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  hits.forEach((val, key) => {
    if (now > val.resetAt) {
      hits.delete(key);
    }
  });
}, 5 * 60 * 1000);
cleanupTimer.unref();

export function rateLimiter(maxRequests = 50, windowMs = 60 * 1000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'anonymous';
    const key = `${ip}:${req.path}`;
    const now = Date.now();

    const record = hits.get(String(key));

    if (!record || now > record.resetAt) {
      hits.set(String(key), { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= maxRequests) {
      res.status(429).json({
        success: false,
        error: 'Too many requests. Please slow down and try again shortly.',
      });
      return;
    }

    record.count++;
    next();
  };
}
