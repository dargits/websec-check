import { pino } from 'pino';
import { loadConfig, type Config } from '../src/config.js';

export function testConfig(overrides: Record<string, string> = {}): Config {
  return loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent', WEB_DIST_DIR: '/nonexistent', ...overrides });
}

export const silentLogger = pino({ level: 'silent' });
