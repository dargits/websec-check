import fs from 'node:fs';
import { pino } from 'pino';
import { chromium } from 'playwright';
import { loadConfig, type Config } from '../src/config.js';
import type { BrowserPool } from '../src/scanner/browser.js';

export function testConfig(overrides: Record<string, string> = {}): Config {
  return loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent', WEB_DIST_DIR: '/nonexistent', ...overrides });
}

export const silentLogger = pino({ level: 'silent' });

const SANDBOX_ERROR_RE = /no usable sandbox|sandbox|clone_newuser|suid|zygote/i;

/**
 * Fail fast with an actionable message if Playwright Chromium is not installed,
 * rather than surfacing a confusing assertion failure later in the test.
 */
export function assertChromiumInstalled(): void {
  const exe = chromium.executablePath();
  if (!exe || !fs.existsSync(exe)) {
    throw new Error(
      `Playwright Chromium browser is missing (expected at "${exe}"). Run \`npx playwright install chromium\` first.`,
    );
  }
}

/**
 * Warm up `pool` and translate Chromium sandbox launch errors into a clear,
 * actionable message pointing to docs/DEPLOYMENT.md.
 */
export async function ensureBrowserReady(pool: BrowserPool): Promise<void> {
  try {
    await pool.getBrowser();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (SANDBOX_ERROR_RE.test(msg)) {
      throw new Error(
        `Chromium failed to launch with sandbox enabled (${msg}). See docs/DEPLOYMENT.md ("Chromium sandbox on Ubuntu 24.04+") for AppArmor/seccomp setup.`,
        { cause: err },
      );
    }
    throw err;
  }
}
