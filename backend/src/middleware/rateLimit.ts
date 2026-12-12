import rateLimit from 'express-rate-limit';

export function createRateLimiter(options: {
  windowMs: number;
  max: number;
  enabled: boolean;
}) {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => !options.enabled,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests, please try again shortly.',
        },
      });
    },
  });
}
