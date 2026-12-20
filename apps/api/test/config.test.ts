import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('applies defaults', () => {
    const cfg = loadConfig({});
    expect(cfg.NODE_ENV).toBe('development');
    expect(cfg.PORT).toBe(3001);
    expect(cfg.SCAN_CONCURRENCY).toBe(1);
    expect(cfg.QUEUE_MAX).toBe(20);
    expect(cfg.SCAN_TIMEOUT_MS).toBe(25_000);
    expect(cfg.ALLOWED_PORTS).toEqual([80, 443]);
    expect(cfg.BLOCKED_HOSTS).toEqual([]);
    expect(cfg.SSRF_TEST_ALLOW_LOOPBACK).toBe(false);
    expect(cfg.CHROMIUM_SANDBOX).toBe(true);
    expect(cfg.TRUST_PROXY).toBe('loopback, uniquelocal');
  });

  it('parses TRUST_PROXY and disables it when empty or false', () => {
    expect(loadConfig({ TRUST_PROXY: '' }).TRUST_PROXY).toBe(false);
    expect(loadConfig({ TRUST_PROXY: '   ' }).TRUST_PROXY).toBe(false);
    expect(loadConfig({ TRUST_PROXY: 'false' }).TRUST_PROXY).toBe(false);
    expect(loadConfig({ TRUST_PROXY: 'loopback' }).TRUST_PROXY).toBe('loopback');
  });

  it('handles CHROMIUM_SANDBOX dev-only toggle and refuses disabling in production', () => {
    expect(loadConfig({ NODE_ENV: 'development', CHROMIUM_SANDBOX: 'false' }).CHROMIUM_SANDBOX).toBe(false);
    expect(loadConfig({ NODE_ENV: 'test', CHROMIUM_SANDBOX: 'false' }).CHROMIUM_SANDBOX).toBe(false);
    expect(loadConfig({ NODE_ENV: 'production' }).CHROMIUM_SANDBOX).toBe(true);
    expect(() => loadConfig({ NODE_ENV: 'production', CHROMIUM_SANDBOX: 'false' })).toThrow(
      /CHROMIUM_SANDBOX/,
    );
  });

  it('parses lists', () => {
    const cfg = loadConfig({ ALLOWED_PORTS: '80, 443,8080', BLOCKED_HOSTS: 'Evil.com, .bad.org.' });
    expect(cfg.ALLOWED_PORTS).toEqual([80, 443, 8080]);
    expect(cfg.BLOCKED_HOSTS).toEqual(['evil.com', 'bad.org']);
  });

  it('rejects invalid values', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow(/Invalid configuration/);
    expect(() => loadConfig({ ALLOWED_PORTS: '80,99999' })).toThrow(/ALLOWED_PORTS/);
    expect(() => loadConfig({ NODE_ENV: 'staging' })).toThrow();
  });

  it.each(['production', 'development'])('refuses SSRF_TEST_ALLOW_LOOPBACK when NODE_ENV=%s', (env) => {
    expect(() => loadConfig({ NODE_ENV: env, SSRF_TEST_ALLOW_LOOPBACK: 'true' })).toThrow(
      /SSRF_TEST_ALLOW_LOOPBACK/,
    );
  });

  it('refuses other test-only switches outside test', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', TEST_IGNORE_HTTPS_ERRORS: 'true' })).toThrow();
    expect(() => loadConfig({ NODE_ENV: 'production', TEST_HTTP_REDIRECT_PORT: '8080' })).toThrow();
  });

  it('allows test-only switches when NODE_ENV=test', () => {
    const cfg = loadConfig({ NODE_ENV: 'test', SSRF_TEST_ALLOW_LOOPBACK: 'true' });
    expect(cfg.SSRF_TEST_ALLOW_LOOPBACK).toBe(true);
  });
});
