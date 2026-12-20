import { Router } from 'express';
import type { BrowserHealth, HealthResponse } from '@websec/shared';

export interface QueueStats {
  size: number;
  pending: number;
}

export interface BrowserStatus {
  browser: BrowserHealth;
  sandbox: boolean;
}

export function healthRouter(getStats: () => QueueStats, getBrowserStatus: () => BrowserStatus): Router {
  const router = Router();
  router.get('/healthz', (_req, res) => {
    const { browser, sandbox } = getBrowserStatus();
    const body: HealthResponse = { ok: true, queue: getStats(), browser, sandbox };
    res.setHeader('Cache-Control', 'no-store');
    res.json(body);
  });
  return router;
}
