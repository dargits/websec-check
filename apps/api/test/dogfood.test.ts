import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateSelfSignedCert } from './self-signed.js';
import { createRateLimiters } from '../src/rate-limit.js';
import { BrowserPool } from '../src/scanner/browser.js';
import { collectEvidence } from '../src/scanner/collect.js';
import { scoreEvidence } from '../src/scanner/scoring.js';
import { createApp, policyFromConfig } from '../src/server.js';
import { assertChromiumInstalled, ensureBrowserReady, silentLogger, testConfig } from './helpers.js';

describe('dogfooding: WebSec Check scores A on its own scanner (§8, M7)', () => {
  let httpsServer: https.Server;
  let redirectServer: http.Server;
  let httpsPort: number;
  let redirectPort: number;
  let pool: BrowserPool;
  let tempDistDir: string | null = null;

  beforeAll(async () => {
    assertChromiumInstalled();

    const realDist = path.resolve(process.cwd(), 'apps/web/dist');
    let webDistDir = realDist;
    if (!fs.existsSync(path.join(realDist, 'index.html'))) {
      // When unit tests run before `npm run build` (e.g. in CI), serve a minimal
      // placeholder index.html so the SPA route returns 200 with all security headers.
      tempDistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'websec-dogfood-'));
      fs.writeFileSync(
        path.join(tempDistDir, 'index.html'),
        '<!doctype html><html lang="vi"><head><title>WebSec Check</title></head><body>OK</body></html>',
      );
      webDistDir = tempDistDir;
    }

    const appConfig = testConfig({
      WEB_DIST_DIR: webDistDir,
    });
    const app = createApp({
      config: appConfig,
      logger: silentLogger,
      limiters: createRateLimiters(true),
    });

    const { key, cert } = generateSelfSignedCert('127.0.0.1');
    httpsServer = https.createServer({ key, cert }, app);
    await new Promise<void>((r) => httpsServer.listen(0, '127.0.0.1', r));
    httpsPort = (httpsServer.address() as { port: number }).port;

    redirectServer = http.createServer((req, res) => {
      res.writeHead(301, { location: `https://127.0.0.1:${httpsPort}${req.url || '/'}` });
      res.end();
    });
    await new Promise<void>((r) => redirectServer.listen(0, '127.0.0.1', r));
    redirectPort = (redirectServer.address() as { port: number }).port;
  });

  afterAll(async () => {
    if (pool) await pool.close();
    await new Promise<void>((r) => httpsServer.close(() => r()));
    await new Promise<void>((r) => redirectServer.close(() => r()));
    if (tempDistDir) fs.rmSync(tempDistDir, { recursive: true, force: true });
  });

  it('scores Grade A (100/100) with zero console errors when served over HTTPS + HTTP redirect', async () => {
    const scanConfig = testConfig({
      SSRF_TEST_ALLOW_LOOPBACK: 'true',
      TEST_IGNORE_HTTPS_ERRORS: 'true',
      TEST_HTTP_REDIRECT_PORT: String(redirectPort),
      ALLOWED_PORTS: `80,443,${httpsPort},${redirectPort}`,
      EGRESS_PROXY_PORT: '0',
    });
    const policy = policyFromConfig(scanConfig);
    pool = new BrowserPool({ config: scanConfig, logger: silentLogger, policy });
    await ensureBrowserReady(pool);

    const evidence = await collectEvidence({
      url: `https://127.0.0.1:${httpsPort}/`,
      pool,
      policy,
      config: scanConfig,
    });
    const result = scoreEvidence(evidence);

    expect(result.grade).toBe('A');
    expect(result.score).toBe(100);
    expect(evidence.consoleErrors.count).toBe(0);
  }, 30_000);
});
