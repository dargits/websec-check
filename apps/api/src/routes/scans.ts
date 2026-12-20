import { Router } from 'express';
import { z } from 'zod';
import type { CreateScanResponse } from '@websec/shared';
import { sendError } from '../http-errors.js';
import type { ScanQueue } from '../queue.js';
import type { RateLimiters } from '../rate-limit.js';
import { pickResolver, resolveAndValidate, type Resolver } from '../security/safe-dns.js';
import { checkUrl, MAX_URL_LENGTH, type PolicyOptions } from '../security/url-policy.js';

const CreateScanBody = z.object({
  url: z
    .string({ error: 'Vui lòng nhập URL hợp lệ.' })
    .trim()
    .min(1, 'Vui lòng nhập URL.')
    .max(MAX_URL_LENGTH, `URL quá dài (tối đa ${MAX_URL_LENGTH} ký tự).`),
});

const ScanIdParam = z.string().regex(/^[A-Za-z0-9_-]{12}$/, 'Mã kết quả không hợp lệ.');

export interface ScansRouterDeps {
  queue: ScanQueue;
  policy: PolicyOptions;
  limiters: RateLimiters;
  /** Test-only DNS resolver override (enforced by pickResolver). */
  resolver?: Resolver;
}

export function scansRouter(deps: ScansRouterDeps): Router {
  const router = Router();
  const resolver = pickResolver(deps.resolver);

  router.post(
    '/api/scans',
    deps.limiters.postScanMinute,
    deps.limiters.postScanDay,
    async (req, res, next) => {
      try {
        const parsed = CreateScanBody.safeParse(req.body);
        if (!parsed.success) {
          const msg = parsed.error.issues[0]?.message ?? 'URL không hợp lệ.';
          sendError(res, 400, 'INVALID_URL', msg);
          return;
        }

        // Layer 1: URL + IP literal policy
        const urlVerdict = checkUrl(parsed.data.url, deps.policy);
        if (!urlVerdict.ok) {
          sendError(res, 400, urlVerdict.code, urlVerdict.reason);
          return;
        }

        // Layer 2: DNS pre-validation
        const dnsVerdict = await resolveAndValidate(urlVerdict.hostname, deps.policy, resolver);
        if (!dnsVerdict.ok) {
          sendError(res, 400, dnsVerdict.code, dnsVerdict.reason);
          return;
        }

        const normalizedUrl = urlVerdict.url.href;
        const outcome = deps.queue.enqueue(normalizedUrl);
        if (outcome.kind === 'draining') {
          sendError(res, 503, 'SHUTTING_DOWN', 'Hệ thống đang bảo trì. Vui lòng thử lại sau ít phút.');
          return;
        }
        if (outcome.kind === 'full') {
          sendError(res, 503, 'QUEUE_FULL', 'Hàng đợi quét hiện đã đầy. Vui lòng thử lại sau vài giây.');
          return;
        }

        const body: CreateScanResponse = {
          id: outcome.job.id,
          status: outcome.job.status,
          ...(outcome.job.position !== undefined ? { position: outcome.job.position } : {}),
        };
        res.status(outcome.kind === 'cached' ? 200 : 202).json(body);
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/api/scans/:id', deps.limiters.getScan, (req, res) => {
    const idCheck = ScanIdParam.safeParse(req.params.id);
    if (!idCheck.success) {
      sendError(res, 404, 'NOT_FOUND', 'Không tìm thấy kết quả quét hoặc kết quả đã hết hạn.');
      return;
    }
    const job = deps.queue.get(idCheck.data);
    if (!job) {
      sendError(res, 404, 'NOT_FOUND', 'Không tìm thấy kết quả quét hoặc kết quả đã hết hạn.');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(job);
  });

  return router;
}
