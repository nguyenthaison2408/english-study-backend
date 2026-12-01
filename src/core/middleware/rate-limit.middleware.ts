import { Request, Response, NextFunction } from 'express';
export default function rateLimit(max: number, windowMs = 60000) {
  const entries = new Map<string, { count: number; reset: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    for (const [key, value] of entries) if (value.reset <= now) entries.delete(key);
    const key = req.user?.id || req.ip || 'unknown';
    const value = entries.get(key) || { count: 0, reset: now + windowMs };
    entries.set(key, value);
    if (++value.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((value.reset - now) / 1000)));
      return res.status(429).json({ message: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.' });
    }
    next();
  };
}
