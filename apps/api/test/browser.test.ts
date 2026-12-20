import { describe, expect, it, vi } from 'vitest';
import type { Browser, LaunchOptions } from 'playwright';
import type { Logger } from 'pino';
import { BrowserPool, buildLaunchOptions } from '../src/scanner/browser.js';
import { policyFromConfig } from '../src/server.js';
import { testConfig } from './helpers.js';

describe('buildLaunchOptions', () => {
  it('enables chromiumSandbox: true by default', () => {
    const cfg = testConfig();
    const opts = buildLaunchOptions(cfg, 3128);
    expect(opts.chromiumSandbox).toBe(true);
    expect(opts.headless).toBe(true);
    expect(opts.args).toContain('--proxy-server=http://127.0.0.1:3128');
    expect(opts.args).toContain('--proxy-bypass-list=<-loopback>');
    expect(opts.args).not.toContain('--no-sandbox');
  });

  it('allows disabling chromiumSandbox only when explicitly configured', () => {
    const cfg = testConfig({ CHROMIUM_SANDBOX: 'false' });
    const opts = buildLaunchOptions(cfg, 3128);
    expect(opts.chromiumSandbox).toBe(false);
  });
});

describe('BrowserPool launch & sandbox error handling', () => {
  it('passes chromiumSandbox: true to launcher and logs sandbox state', async () => {
    const config = testConfig({ EGRESS_PROXY_PORT: '0' });
    const info = vi.fn();
    const error = vi.fn();
    const warn = vi.fn();
    const logger = { info, error, warn } as unknown as Logger;

    let captured: LaunchOptions | undefined;
    const fakeBrowser = {
      isConnected: () => true,
      on: vi.fn(),
      close: vi.fn().mockResolvedValue(undefined),
    } as unknown as Browser;

    const pool = new BrowserPool({
      config,
      logger,
      policy: policyFromConfig(config),
      launcher: async (opts) => {
        captured = opts;
        return fakeBrowser;
      },
    });

    try {
      expect(pool.status()).toEqual({ browser: 'error', sandbox: true });
      expect(await pool.warmup()).toBe(true);
      expect(pool.status()).toEqual({ browser: 'ready', sandbox: true });
      expect(captured?.chromiumSandbox).toBe(true);
      expect(info).toHaveBeenCalledWith({ chromiumSandbox: true }, expect.stringMatching(/sandbox enabled/i));
    } finally {
      await pool.close();
    }
  });

  it('logs a clear error, reports browser: error on warmup failure, and does not fall back', async () => {
    const config = testConfig({ EGRESS_PROXY_PORT: '0' });
    const info = vi.fn();
    const error = vi.fn();
    const warn = vi.fn();
    const logger = { info, error, warn } as unknown as Logger;

    const launcher = vi.fn().mockRejectedValue(new Error('No usable sandbox! Update your kernel'));

    const pool = new BrowserPool({
      config,
      logger,
      policy: policyFromConfig(config),
      launcher,
    });

    try {
      expect(await pool.warmup()).toBe(false);
      expect(pool.status()).toEqual({ browser: 'error', sandbox: true });
      // Must NOT retry / fall back with --no-sandbox
      expect(launcher).toHaveBeenCalledTimes(1);
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ chromiumSandbox: true }),
        expect.stringMatching(/refusing to fall back/i),
      );
    } finally {
      await pool.close();
    }
  });
});
