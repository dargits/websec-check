import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/server.js';
import { silentLogger, testConfig } from './helpers.js';

function makeApp() {
  return createApp({
    config: testConfig(),
    logger: silentLogger,
    queueStats: () => ({ size: 2, pending: 1 }),
  });
}

describe('app', () => {
  it('GET /healthz returns ok, queue stats, browser status and sandbox flag', async () => {
    const res = await request(makeApp()).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, queue: { size: 2, pending: 1 }, browser: 'ready', sandbox: true });
  });

  it('GET /healthz reports browser: error when browserStatus reports error', async () => {
    const app = createApp({
      config: testConfig(),
      logger: silentLogger,
      queueStats: () => ({ size: 0, pending: 0 }),
      browserStatus: () => ({ browser: 'error', sandbox: true }),
    });
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, queue: { size: 0, pending: 0 }, browser: 'error', sandbox: true });
  });

  it('sets strict security headers', async () => {
    const res = await request(makeApp()).get('/healthz');
    const csp = res.headers['content-security-policy'];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');
    expect(res.headers['strict-transport-security']).toMatch(/max-age=63072000; includeSubDomains/);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['cross-origin-opener-policy']).toBe('same-origin');
    expect(res.headers['permissions-policy']).toContain('camera=()');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns JSON 404 for unknown API routes', async () => {
    const res = await request(makeApp()).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('rejects oversized JSON bodies', async () => {
    const res = await request(makeApp())
      .post('/api/anything')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ url: 'x'.repeat(5000) }));
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('serves prerendered HTML, redirects / (302) and legacy paths (301), and returns real 404s', async () => {
    const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'websec-spa-'));
    fs.writeFileSync(path.join(tmpDist, 'index.html'), '<!doctype html><title>SPA</title>');
    fs.mkdirSync(path.join(tmpDist, 'vi', 'about'), { recursive: true });
    fs.mkdirSync(path.join(tmpDist, 'en', 'about'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDist, 'vi', 'about', 'index.html'),
      '<!doctype html><title>VI About</title>',
    );
    fs.writeFileSync(
      path.join(tmpDist, 'en', 'about', 'index.html'),
      '<!doctype html><title>EN About</title>',
    );
    fs.writeFileSync(path.join(tmpDist, 'en', '404.html'), '<!doctype html><title>EN 404</title>');
    try {
      const app = createApp({
        config: testConfig({ WEB_DIST_DIR: tmpDist }),
        logger: silentLogger,
        queueStats: () => ({ size: 0, pending: 0 }),
      });

      // Root 302 with Vary
      const rootVi = await request(app).get('/').set('Accept-Language', 'vi-VN,vi;q=0.9');
      expect(rootVi.status).toBe(302);
      expect(rootVi.headers.location).toBe('/vi');
      expect(rootVi.headers.vary).toContain('Accept-Language');
      expect(rootVi.headers.vary).toContain('Cookie');

      const rootCookie = await request(app).get('/').set('Cookie', 'lang=en').set('Accept-Language', 'vi-VN');
      expect(rootCookie.status).toBe(302);
      expect(rootCookie.headers.location).toBe('/en');

      // Legacy 301 preserving query string
      const legacy = await request(app).get('/privacy?src=test').set('Accept-Language', 'en-US');
      expect(legacy.status).toBe(301);
      expect(legacy.headers.location).toBe('/en/privacy?src=test');

      // Trailing slash 301
      const trailing = await request(app).get('/en/about/');
      expect(trailing.status).toBe(301);
      expect(trailing.headers.location).toBe('/en/about');

      // Prerendered static route
      const viAbout = await request(app).get('/vi/about');
      expect(viAbout.status).toBe(200);
      expect(viAbout.text).toContain('<title>VI About</title>');

      // Dynamic result route with X-Robots-Tag: noindex, nofollow
      const enResult = await request(app).get('/en/r/abc123456789');
      expect(enResult.status).toBe(200);
      expect(enResult.text).toContain('<title>SPA</title>');
      expect(enResult.headers['x-robots-tag']).toBe('noindex, nofollow');

      // Unknown localized path -> real HTTP 404 with localized 404.html
      const en404 = await request(app).get('/en/xyz');
      expect(en404.status).toBe(404);
      expect(en404.text).toContain('<title>EN 404</title>');
      expect(en404.headers['x-robots-tag']).toBe('noindex, nofollow');

      // Unknown API path -> JSON 404
      const apiMiss = await request(app).get('/api/unknown');
      expect(apiMiss.status).toBe(404);
      expect(apiMiss.body.error.code).toBe('NOT_FOUND');
    } finally {
      fs.rmSync(tmpDist, { recursive: true, force: true });
    }
  });

  it('rejects malformed JSON', async () => {
    const res = await request(makeApp())
      .post('/api/anything')
      .set('content-type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});
