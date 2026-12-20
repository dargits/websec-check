import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import type { Logger } from 'pino';
import { loadConfig, type Config } from './config.js';
import { createGeoIpService, type GeoIpService } from './geoip.js';
import { sendError } from './http-errors.js';
import { resolveServerRoute } from './locale-redirect.js';
import { createLogger } from './logger.js';
import { ScanQueue } from './queue.js';
import { createRateLimiters, type RateLimiters } from './rate-limit.js';
import { healthRouter, type BrowserStatus, type QueueStats } from './routes/health.js';
import { ipRouter } from './routes/ip.js';
import { scansRouter } from './routes/scans.js';
import { BrowserPool } from './scanner/browser.js';
import { collectEvidence } from './scanner/collect.js';
import { scoreEvidence } from './scanner/scoring.js';
import { securityHeaders } from './security-headers.js';
import type { Resolver } from './security/safe-dns.js';
import type { PolicyOptions } from './security/url-policy.js';

export interface AppDeps {
  config: Config;
  logger: Logger;
  queueStats?: () => QueueStats;
  browserStatus?: () => BrowserStatus;
  queue?: ScanQueue;
  policy?: PolicyOptions;
  geoip?: GeoIpService;
  limiters?: RateLimiters;
  /** Test-only DNS resolver override. */
  resolver?: Resolver;
}

export function policyFromConfig(config: Config): PolicyOptions {
  return {
    allowedPorts: config.ALLOWED_PORTS,
    blockedHosts: config.BLOCKED_HOSTS,
    allowLoopback: config.SSRF_TEST_ALLOW_LOOPBACK,
  };
}

/** Build the Express app. Exported for tests (supertest). */
export function createApp(deps: AppDeps): Express {
  const { config, logger } = deps;
  const app = express();

  app.disable('x-powered-by');
  // Trust proxy (default: "loopback, uniquelocal"). Safe in production because
  // docker-compose binds port 3001 to 127.0.0.1 on the host (only host Nginx
  // can reach the container over the Docker bridge) and Nginx overwrites
  // X-Forwarded-For with $remote_addr (never appends), preventing IP spoofing.
  // When TRUST_PROXY is empty, Express receives `false` and ignores X-Forwarded-For.
  app.set('trust proxy', config.TRUST_PROXY);
  app.set('etag', false);

  app.use(securityHeaders(config));
  app.use(express.json({ limit: '4kb', strict: true }));

  const getQueueStats =
    deps.queueStats ?? (deps.queue ? () => deps.queue!.stats() : () => ({ size: 0, pending: 0 }));
  const getBrowserStatus =
    deps.browserStatus ?? (() => ({ browser: 'ready' as const, sandbox: config.CHROMIUM_SANDBOX }));
  app.use(healthRouter(getQueueStats, getBrowserStatus));

  const limiters = deps.limiters ?? createRateLimiters();
  const policy = deps.policy ?? policyFromConfig(config);

  if (deps.queue) {
    app.use(scansRouter({ queue: deps.queue, policy, limiters, resolver: deps.resolver }));
  }

  const geoip: GeoIpService = deps.geoip ?? { lookup: () => ({ country: null, asn: null }) };
  app.use(ipRouter({ geoip, limiters }));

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

/** Serve static assets, prerendered localized HTML, 302/301 locale redirects, and real 404s. */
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
  // `redirect: false` prevents express.static from appending trailing slashes to
  // prerendered directories like /vi, /en, /en/about.
  app.use(express.static(dist, { index: false, redirect: false, maxAge: '1h' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }

    const qIdx = req.originalUrl.indexOf('?');
    const rawSearch = qIdx === -1 ? '' : req.originalUrl.slice(qIdx);
    const action = resolveServerRoute(
      req.path,
      rawSearch,
      req.headers.cookie,
      req.headers['accept-language'],
    );

    if (action.kind === 'redirect') {
      if (action.vary) {
        res.setHeader('Vary', 'Accept-Language, Cookie');
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.redirect(action.status, action.location);
      return;
    }

    if (action.kind === 'prerender') {
      const target = path.join(dist, action.relPath);
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(fs.existsSync(target) ? target : indexHtml);
      return;
    }

    if (action.kind === 'dynamic-result') {
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.sendFile(indexHtml);
      return;
    }

    // Real HTTP 404 with localized 404 page
    const notFoundFile = path.join(dist, action.locale, '404.html');
    res.status(404);
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.sendFile(fs.existsSync(notFoundFile) ? notFoundFile : indexHtml);
  });
}

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config);
  const policy = policyFromConfig(config);
  const geoip = await createGeoIpService(config.GEOIP_DIR, logger);
  const pool = new BrowserPool({ config, logger, policy });

  const queue = new ScanQueue({
    config,
    logger,
    runner: async (url) => {
      const evidence = await collectEvidence({ url, pool, policy, config });
      return scoreEvidence(evidence);
    },
  });

  const app = createApp({
    config,
    logger,
    queue,
    policy,
    geoip,
    browserStatus: () => pool.status(),
  });

  // Fail fast: warm up Chromium once at startup so /healthz reports browser: "ready" | "error".
  await pool.warmup();

  const server = app.listen(config.PORT, config.HOST, () => {
    logger.info({ port: config.PORT, ...pool.status() }, 'websec-check listening');
  });

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'shutting down gracefully');
    const forceTimer = setTimeout(() => process.exit(1), 32_000);
    forceTimer.unref();

    server.close(() => {
      logger.info('HTTP server closed');
    });
    void queue
      .drain(30_000)
      .then(() => pool.close())
      .finally(() => process.exit(0));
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
