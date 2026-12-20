import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import type { Logger } from 'pino';
import { loadConfig, type Config } from './config.js';
import { createLogger } from './logger.js';
import { securityHeaders } from './security-headers.js';
import { healthRouter, type QueueStats } from './routes/health.js';
import { sendError } from './http-errors.js';

export interface AppDeps {
  config: Config;
  logger: Logger;
  queueStats: () => QueueStats;
}

/** Build the Express app. Exported for tests (supertest). */
export function createApp(deps: AppDeps): Express {
  const { config, logger } = deps;
  const app = express();

  app.disable('x-powered-by');
  // Only trust X-Forwarded-For when the direct peer is the host Nginx on loopback.
  app.set('trust proxy', 'loopback');
  app.set('etag', false);

  app.use(securityHeaders(config));
  app.use(express.json({ limit: '4kb', strict: true }));

  app.use(healthRouter(deps.queueStats));

  // Unknown API routes → JSON 404.
  app.use('/api', (_req, res) => {
    sendError(res, 404, 'NOT_FOUND', 'Không tìm thấy tài nguyên.');
  });

  mountSpa(app, config, logger);

  app.use((_req, res) => {
    sendError(res, 404, 'NOT_FOUND', 'Không tìm thấy tài nguyên.');
  });

  // Error handler (body parser errors etc.). Never echo internal details.
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const e = err as { type?: string; status?: number };
    if (e.type === 'entity.too.large') {
      sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Dữ liệu gửi lên quá lớn.');
      return;
    }
    if (e.type === 'entity.parse.failed' || e.status === 400) {
      sendError(res, 400, 'INVALID_JSON', 'Dữ liệu gửi lên không phải JSON hợp lệ.');
      return;
    }
    logger.error({ err }, 'unhandled error');
    sendError(res, 500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi máy chủ. Vui lòng thử lại sau.');
  });

  return app;
}

function resolveWebDist(config: Config): string | null {
  const candidates = config.WEB_DIST_DIR
    ? [path.resolve(config.WEB_DIST_DIR)]
    : [path.resolve(process.cwd(), 'apps/web/dist'), path.resolve(process.cwd(), '../web/dist')];
  return candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) ?? null;
}

/** Serve the built SPA with history fallback (all non-/api GET → index.html). */
function mountSpa(app: Express, config: Config, logger: Logger): void {
  const dist = resolveWebDist(config);
  if (!dist) {
    logger.warn('web dist not found; SPA static serving disabled');
    return;
  }
  const indexHtml = path.join(dist, 'index.html');
  app.use(
    '/assets',
    express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y', index: false }),
  );
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(indexHtml);
  });
}

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config);
  const app = createApp({ config, logger, queueStats: () => ({ size: 0, pending: 0 }) });
  const server = app.listen(config.PORT, config.HOST, () => {
    logger.info({ port: config.PORT }, 'websec-check listening');
  });
  const shutdown = (signal: string) => {
    logger.info({ signal }, 'shutting down');
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 30_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

const isEntry = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntry) {
  main().catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
}
