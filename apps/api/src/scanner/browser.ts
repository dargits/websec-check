import { chromium, type Browser, type BrowserContext, type LaunchOptions } from 'playwright';
import type { Logger } from 'pino';
import type { BrowserHealth } from '@websec/shared';
import type { Config } from '../config.js';
import { EgressProxy } from '../security/egress-proxy.js';
import type { PolicyOptions } from '../security/url-policy.js';

export type ChromiumLauncher = (options: LaunchOptions) => Promise<Browser>;

export interface BrowserPoolOptions {
  config: Config;
  logger: Logger;
  policy: PolicyOptions;
  /** Optional launcher override for unit tests; defaults to `playwright.chromium.launch`. */
  launcher?: ChromiumLauncher;
}

const SANDBOX_ERROR_RE = /no usable sandbox|sandbox|clone_newuser|suid|zygote/i;

/**
 * Build Playwright Chromium launch options.
 * `chromiumSandbox` MUST be explicitly set because Playwright defaults it to `false`
 * (which passes `--no-sandbox`).
 */
export function buildLaunchOptions(
  config: Pick<Config, 'CHROMIUM_SANDBOX'>,
  fallbackProxyPort: number,
): LaunchOptions {
  return {
    headless: true,
    chromiumSandbox: config.CHROMIUM_SANDBOX,
    args: [
      `--proxy-server=http://127.0.0.1:${fallbackProxyPort}`,
      '--proxy-bypass-list=<-loopback>',
      '--disable-quic',
      '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
      '--disable-dev-shm-usage',
      '--no-first-run',
    ],
  };
}

/**
 * Manages one shared Chromium instance (launched lazily, restarted if it
 * crashes) plus the global fallback EgressProxy on EGRESS_PROXY_PORT (§5.1).
 *
 * Each scan opens a fresh BrowserContext pointed at its own per-scan
 * EgressProxy so per-scan connection/byte limits and blocked counts stay
 * isolated while the browser-wide proxy still enforces the same policy for any
 * background Chromium traffic.
 */
export class BrowserPool {
  private browser: Browser | null = null;
  private launching: Promise<Browser> | null = null;
  private fallbackProxy: EgressProxy | null = null;
  private fallbackPort = 0;
  private closing = false;
  private readonly launchFn: ChromiumLauncher;

  constructor(private readonly opts: BrowserPoolOptions) {
    this.launchFn = opts.launcher ?? ((options) => chromium.launch(options));
  }

  status(): { browser: BrowserHealth; sandbox: boolean } {
    return {
      browser: this.browser !== null && this.browser.isConnected() ? 'ready' : 'error',
      sandbox: this.opts.config.CHROMIUM_SANDBOX,
    };
  }

  /**
   * Launch Chromium eagerly at startup so sandbox / seccomp / AppArmor failures
   * surface immediately in logs and `/healthz` instead of waiting for the first scan.
   */
  async warmup(): Promise<boolean> {
    try {
      await this.getBrowser();
      return true;
    } catch {
      return false;
    }
  }

  private async ensureFallbackProxy(): Promise<number> {
    if (this.fallbackProxy) return this.fallbackPort;
    const proxy = new EgressProxy({ policy: this.opts.policy });
    const port = await proxy.listen(this.opts.config.EGRESS_PROXY_PORT);
    this.fallbackProxy = proxy;
    this.fallbackPort = port;
    this.opts.logger.info({ port }, 'fallback egress proxy listening');
    return port;
  }

  async getBrowser(): Promise<Browser> {
    if (this.closing) throw new Error('BrowserPool is shutting down');
    if (this.browser && this.browser.isConnected()) return this.browser;
    if (this.launching) return this.launching;

    this.launching = (async () => {
      const proxyPort = await this.ensureFallbackProxy();
      const launchOptions = buildLaunchOptions(this.opts.config, proxyPort);

      let browser: Browser;
      try {
        browser = await this.launchFn(launchOptions);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (launchOptions.chromiumSandbox && SANDBOX_ERROR_RE.test(msg)) {
          this.opts.logger.error(
            { err, chromiumSandbox: true },
            'Chromium failed to launch with sandbox enabled. Ensure the Docker seccomp profile / user namespaces are configured; refusing to fall back to --no-sandbox.',
          );
        } else {
          this.opts.logger.error(
            { err, chromiumSandbox: launchOptions.chromiumSandbox },
            'Chromium launch failed',
          );
        }
        throw err;
      }

      browser.on('disconnected', () => {
        if (this.browser === browser) {
          this.browser = null;
          if (!this.closing) this.opts.logger.warn('chromium disconnected; will relaunch on next scan');
        }
      });
      this.browser = browser;
      this.opts.logger.info(
        { chromiumSandbox: Boolean(launchOptions.chromiumSandbox) },
        launchOptions.chromiumSandbox
          ? 'chromium launched with sandbox enabled'
          : 'chromium launched with sandbox DISABLED (dev-only)',
      );
      return browser;
    })();

    try {
      return await this.launching;
    } finally {
      this.launching = null;
    }
  }

  /**
   * Create a fresh BrowserContext routed through `scanProxyPort`.
   * Caller MUST close the context in a `finally` block.
   */
  async newContext(scanProxyPort: number): Promise<BrowserContext> {
    const browser = await this.getBrowser();
    const version = browser.version();
    const aboutUrl = `${this.opts.config.PUBLIC_BASE_URL.replace(/\/$/, '')}/about`;
    const userAgent = `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36 WebSecCheck/1.0 (+${aboutUrl})`;

    return browser.newContext({
      acceptDownloads: false,
      serviceWorkers: 'block',
      ignoreHTTPSErrors: this.opts.config.TEST_IGNORE_HTTPS_ERRORS,
      viewport: { width: 1366, height: 768 },
      locale: 'vi-VN',
      userAgent,
      proxy: {
        server: `http://127.0.0.1:${scanProxyPort}`,
        bypass: '<-loopback>',
      },
    });
  }

  async close(): Promise<void> {
    this.closing = true;
    const browser = this.browser;
    this.browser = null;
    if (browser) {
      await browser.close().catch(() => undefined);
    }
    const proxy = this.fallbackProxy;
    this.fallbackProxy = null;
    if (proxy) {
      await proxy.close().catch(() => undefined);
    }
  }
}
