import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { sendError } from './http-errors.js';

function makeLimiter(windowMs: number, limit: number, message: string): RequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res, _next, opts) => {
      const retryAfterSec = Math.ceil(opts.windowMs / 1000);
      if (!res.getHeader('Retry-After')) {
        res.setHeader('Retry-After', String(retryAfterSec));
      }
      sendError(res, 429, 'RATE_LIMITED', message);
    },
  });
}

export interface RateLimiters {
  postScanMinute: RequestHandler;
  postScanDay: RequestHandler;
  getScan: RequestHandler;
  getIp: RequestHandler;
}

const passThrough: RequestHandler = (_req, _res, next) => next();

export function createRateLimiters(disabled = false): RateLimiters {
  if (disabled) {
    return {
      postScanMinute: passThrough,
      postScanDay: passThrough,
      getScan: passThrough,
      getIp: passThrough,
    };
  }
  return {
    postScanMinute: makeLimiter(
      60_000,
      5,
      'Bạn gửi quá nhiều yêu cầu quét (tối đa 5 lượt/phút). Vui lòng chờ một lát rồi thử lại.',
    ),
    postScanDay: makeLimiter(
      24 * 60 * 60 * 1000,
      30,
      'Bạn đã đạt giới hạn 30 lượt quét mỗi ngày. Vui lòng quay lại vào ngày mai.',
    ),
    getScan: makeLimiter(60_000, 120, 'Quá nhiều yêu cầu kiểm tra kết quả. Vui lòng thử lại sau ít phút.'),
    getIp: makeLimiter(60_000, 30, 'Quá nhiều yêu cầu kiểm tra IP. Vui lòng thử lại sau ít phút.'),
  };
}
