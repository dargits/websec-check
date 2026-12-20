import { Router } from 'express';
import type { HealthResponse } from '@websec/shared';

export interface QueueStats {
  size: number;
  pending: number;
}

export function healthRouter(getStats: () => QueueStats): Router {
  const router = Router();
  router.get('/healthz', (_req, res) => {
    const body: HealthResponse = { ok: true, queue: getStats() };
    res.json(body);
  });
  return router;
}
