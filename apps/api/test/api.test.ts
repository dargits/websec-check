import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { ScanResult } from '@websec/shared';
import type { GeoIpService } from '../src/geoip.js';
import { ScanQueue } from '../src/queue.js';
import { createRateLimiters } from '../src/rate-limit.js';
import { BrowserPool } from '../src/scanner/browser.js';
import { collectEvidence } from '../src/scanner/collect.js';
import { scoreEvidence } from '../src/scanner/scoring.js';
import type { Resolver } from '../src/security/safe-dns.js';
import { createApp, policyFromConfig } from '../src/server.js';
import { assertChromiumInstalled, ensureBrowserReady, silentLogger, testConfig } from './helpers.js';

const publicResolver: Resolver = async (host) => {
  if (host === 'example.com') return [{ address: '93.184.215.14', family: 4 }];
  if (host === 'private.example') return [{ address: '10.0.0.5', family: 4 }];
  throw new Error('ENOTFOUND');
};

function fakeResult(url: string): ScanResult {
  return {
    url,
    finalUrl: url,
    statusCode: 200,
    redirectChain: [],
    score: 95,
    grade: 'A',
    groups: [
      { group: 'https', points: 25, maxPoints: 25 },
      { group: 'headers', points: 30, maxPoints: 35 },
      { group: 'cookies', points: 15, maxPoints: 15 },
      { group: 'content', points: 15, maxPoints: 15 },
      { group: 'disclosure', points: 10, maxPoints: 10 },
    ],
    findings: [],
    blockedRequests: 0,
    scannedAt: new Date().toISOString(),
    durationMs: 120,
  };
}

describe('API routes (mocked scanner)', () => {
  it('validates URLs and rejects SSRF targets on POST /api/scans', async () => {
    const config = testConfig();
    const queue = new ScanQueue({ config, logger: silentLogger, runner: async (u) => fakeResult(u) });
    const app = createApp({
      config,
      logger: silentLogger,
      queue,
      limiters: createRateLimiters(true),
      resolver: publicResolver,
    });

    const bad = await request(app).post('/api/scans').send({ url: '' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('INVALID_URL');

    const ssrf = await request(app)
      .post('/api/scans')
      .send({ url: 'http://169.254.169.254/latest/meta-data/' });
    expect(ssrf.status).toBe(400);
    expect(ssrf.body.error.code).toBe('URL_NOT_ALLOWED');

    const dnsPriv = await request(app).post('/api/scans').send({ url: 'https://private.example/' });
    expect(dnsPriv.status).toBe(400);
    expect(dnsPriv.body.error.code).toBe('URL_NOT_ALLOWED');
  });

  it('enqueues a scan (202), serves cached job id (200), and returns result on GET /api/scans/:id', async () => {
    const config = testConfig({ RESULT_CACHE_TTL_MINUTES: '10' });
    const queue = new ScanQueue({ config, logger: silentLogger, runner: async (u) => fakeResult(u) });
    const app = createApp({
      config,
      logger: silentLogger,
      queue,
      limiters: createRateLimiters(true),
      resolver: publicResolver,
    });

    const first = await request(app).post('/api/scans').send({ url: 'https://example.com' });
    expect(first.status).toBe(202);
    expect(first.body.id).toMatch(/^[A-Za-z0-9_-]{12}$/);

    const cached = await request(app).post('/api/scans').send({ url: 'https://example.com/' });
    expect(cached.status).toBe(200);
    expect(cached.body.id).toBe(first.body.id);

    // Wait briefly for queue runner
    await new Promise((r) => setTimeout(r, 30));
    const poll = await request(app).get(`/api/scans/${first.body.id}`);
    expect(poll.status).toBe(200);
    expect(poll.body.status).toBe('done');
    expect(poll.body.result.grade).toBe('A');

    const missing = await request(app).get('/api/scans/doesnotexist');
    expect(missing.status).toBe(404);
  });

  it('returns 503 QUEUE_FULL when queue exceeds QUEUE_MAX', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    const config = testConfig({ QUEUE_MAX: '1', RESULT_CACHE_TTL_MINUTES: '0' });
    const queue = new ScanQueue({
      config,
      logger: silentLogger,
      runner: async (u) => {
        await gate;
        return fakeResult(u);
      },
    });
    const app = createApp({
      config,
      logger: silentLogger,
      queue,
      limiters: createRateLimiters(true),
      resolver: publicResolver,
    });

    // 1st starts running immediately, 2nd fills the queue (size=1), 3rd gets 503
    const r1 = await request(app).post('/api/scans').send({ url: 'https://example.com/1' });
    const r2 = await request(app).post('/api/scans').send({ url: 'https://example.com/2' });
    const r3 = await request(app).post('/api/scans').send({ url: 'https://example.com/3' });
    release();
    await queue.drain(5_000);

    expect(r1.status).toBe(202);
    expect(r2.status).toBe(202);
    expect(r3.status).toBe(503);
    expect(r3.body.error.code).toBe('QUEUE_FULL');
  });

  it('enforces rate limiting on POST /api/scans (5/min) with 429 and Retry-After', async () => {
    const config = testConfig({ RESULT_CACHE_TTL_MINUTES: '0' });
    const queue = new ScanQueue({ config, logger: silentLogger, runner: async (u) => fakeResult(u) });
    const app = createApp({
      config,
      logger: silentLogger,
      queue,
      limiters: createRateLimiters(false),
      resolver: publicResolver,
    });

    for (let i = 0; i < 5; i++) {
      const r = await request(app)
        .post('/api/scans')
        .send({ url: `https://example.com/${i}` });
      expect(r.status).toBe(202);
    }
    const limited = await request(app).post('/api/scans').send({ url: 'https://example.com/6' });
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');
    expect(limited.headers['retry-after']).toBeDefined();
  });

  it('GET /api/ip echoes normalized client IP, geoip lookup and accept-language', async () => {
    const config = testConfig();
    const geoip: GeoIpService = {
      lookup: (ip) =>
        ip === '203.0.113.10'
          ? { country: { code: 'VN', name: 'Vietnam' }, asn: { number: 45899, org: 'VNPT Corp' } }
          : { country: null, asn: null },
    };
    const app = createApp({
      config,
      logger: silentLogger,
      geoip,
      limiters: createRateLimiters(true),
    });

    // supertest connects from loopback, so trust proxy ('loopback') honors X-Forwarded-For
    const res = await request(app)
      .get('/api/ip')
      .set('X-Forwarded-For', '203.0.113.10')
      .set('Accept-Language', 'vi-VN,vi;q=0.9');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ip: '203.0.113.10',
      family: 4,
      country: { code: 'VN', name: 'Vietnam' },
      asn: { number: 45899, org: 'VNPT Corp' },
      acceptLanguage: 'vi-VN,vi;q=0.9',
    });
  });
});

describe('API end-to-end scan of a local fixture site (Playwright)', () => {
  let fixtureServer: http.Server;
  let fixturePort: number;
  let pool: BrowserPool;

  beforeAll(async () => {
    assertChromiumInstalled();
    fixtureServer = http.createServer((_req, res) => {
      res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        server: 'Apache/2.4.1',
        'x-powered-by': 'PHP/5.6',
        'set-cookie': 'session_id=SECRET_DO_NOT_LEAK; Path=/',
      });
      res.end('<!doctype html><html><body><h1>Fixture</h1></body></html>');
    });
    await new Promise<void>((r) => fixtureServer.listen(0, '127.0.0.1', r));
    fixturePort = (fixtureServer.address() as { port: number }).port;
  });

  afterAll(async () => {
    if (pool) await pool.close();
    await new Promise<void>((r) => fixtureServer.close(() => r()));
  });

  it('scans local fixture via POST /api/scans and polls GET /api/scans/:id', async () => {
    const config = testConfig({
      SSRF_TEST_ALLOW_LOOPBACK: 'true',
      ALLOWED_PORTS: `80,443,${fixturePort}`,
      EGRESS_PROXY_PORT: '0',
    });
    const policy = policyFromConfig(config);
    pool = new BrowserPool({ config, logger: silentLogger, policy });
    await ensureBrowserReady(pool);
    const queue = new ScanQueue({
      config,
      logger: silentLogger,
      runner: async (url) => scoreEvidence(await collectEvidence({ url, pool, policy, config })),
    });
    const app = createApp({
      config,
      logger: silentLogger,
      queue,
      policy,
      limiters: createRateLimiters(true),
    });

    const create = await request(app)
      .post('/api/scans')
      .send({ url: `http://127.0.0.1:${fixturePort}/` });
    expect(create.status).toBe(202);
    const id = create.body.id as string;

    let job: { status: string; result?: ScanResult } = { status: 'queued' };
    for (let i = 0; i < 60; i++) {
      const poll = await request(app).get(`/api/scans/${id}`);
      job = poll.body;
      if (job.status === 'done' || job.status === 'failed') break;
      await new Promise((r) => setTimeout(r, 250));
    }

    expect(job.status).toBe('done');
    expect(job.result).toBeDefined();
    expect(job.result!.grade).toBe('F');
    expect(JSON.stringify(job.result)).not.toContain('SECRET_DO_NOT_LEAK');
    expect(job.result!.findings.find((f) => f.id === 'server.version')?.points).toBe(0);
    expect(job.result!.findings.find((f) => f.id === 'powered.by')?.points).toBe(0);
    expect(job.result!.findings.find((f) => f.id === 'cookies.httponly')?.points).toBe(0);
  }, 30_000);
});
