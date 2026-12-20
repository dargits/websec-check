import { describe, expect, it } from 'vitest';
import request from 'supertest';
import express from 'express';
import type { ScanResult } from '@websec/shared';
import { ScanQueue } from '../src/queue.js';
import { createRateLimiters } from '../src/rate-limit.js';
import type { Resolver } from '../src/security/safe-dns.js';
import { createApp } from '../src/server.js';
import { silentLogger, testConfig } from './helpers.js';

/**
 * Wrap an Express app so tests can simulate requests arriving from any peer
 * `socket.remoteAddress` (e.g. Docker bridge gateway 172.18.0.1 or a public IP).
 */
function withPeerIp(inner: express.Express, peerIp: string): express.Express {
  const wrapper = express();
  wrapper.use((req, _res, next) => {
    Object.defineProperty(req.socket, 'remoteAddress', { value: peerIp, configurable: true });
    next();
  });
  wrapper.use(inner);
  return wrapper;
}

const fakeResolver: Resolver = async () => [{ address: '93.184.215.14', family: 4 }];
const fakeResult = (url: string): ScanResult => ({
  url,
  finalUrl: url,
  statusCode: 200,
  redirectChain: [],
  score: 100,
  grade: 'A',
  groups: [],
  findings: [],
  blockedRequests: 0,
  scannedAt: new Date().toISOString(),
  durationMs: 10,
});

describe('TRUST_PROXY client IP resolution and rate limiting', () => {
  it('trusts X-Forwarded-For from Docker bridge gateway 172.18.0.1 by default', async () => {
    const config = testConfig();
    const app = createApp({ config, logger: silentLogger, limiters: createRateLimiters(true) });

    const res = await request(withPeerIp(app, '172.18.0.1'))
      .get('/api/ip')
      .set('X-Forwarded-For', '203.0.113.7');

    expect(res.status).toBe(200);
    expect(res.body.ip).toBe('203.0.113.7');
    expect(res.body.family).toBe(4);
  });

  it('ignores spoofed X-Forwarded-For when peer is a public IP', async () => {
    const config = testConfig();
    const app = createApp({ config, logger: silentLogger, limiters: createRateLimiters(true) });

    const res = await request(withPeerIp(app, '198.51.100.5'))
      .get('/api/ip')
      .set('X-Forwarded-For', '203.0.113.7');

    expect(res.status).toBe(200);
    expect(res.body.ip).toBe('198.51.100.5');
  });

  it('ignores X-Forwarded-For completely when TRUST_PROXY is empty', async () => {
    const config = testConfig({ TRUST_PROXY: '' });
    const app = createApp({ config, logger: silentLogger, limiters: createRateLimiters(true) });

    const res = await request(withPeerIp(app, '172.18.0.1'))
      .get('/api/ip')
      .set('X-Forwarded-For', '203.0.113.7');

    expect(res.status).toBe(200);
    expect(res.body.ip).toBe('172.18.0.1');
  });

  it('keys the rate limiter by the real client IP behind 172.18.0.1', async () => {
    const config = testConfig({ RESULT_CACHE_TTL_MINUTES: '0' });
    const queue = new ScanQueue({ config, logger: silentLogger, runner: async (u) => fakeResult(u) });
    const app = createApp({
      config,
      logger: silentLogger,
      queue,
      limiters: createRateLimiters(false),
      resolver: fakeResolver,
    });
    const bridged = withPeerIp(app, '172.18.0.1');

    // Client A exhausts its 5/min bucket
    for (let i = 0; i < 5; i++) {
      const r = await request(bridged)
        .post('/api/scans')
        .set('X-Forwarded-For', '203.0.113.7')
        .send({ url: `https://example.com/${i}` });
      expect(r.status).toBe(202);
    }
    const blockedA = await request(bridged)
      .post('/api/scans')
      .set('X-Forwarded-For', '203.0.113.7')
      .send({ url: 'https://example.com/6' });
    expect(blockedA.status).toBe(429);

    // Client B behind the same Docker bridge gateway gets its own bucket
    const allowedB = await request(bridged)
      .post('/api/scans')
      .set('X-Forwarded-For', '203.0.113.8')
      .send({ url: 'https://example.com/7' });
    expect(allowedB.status).toBe(202);
  });
});
