import fs from 'node:fs';
import { pino } from 'pino';
import { chromium } from 'playwright';
import { loadConfig, type Config } from '../src/config.js';

export function testConfig(overrides: Record<string, string> = {}): Config {
  return loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent', WEB_DIST_DIR: '/nonexistent', ...overrides });
}

export const silentLogger = pino({ level: 'silent' });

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
