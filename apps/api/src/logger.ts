import { pino, type Logger } from 'pino';
import type { Config } from './config.js';

/**
 * Paths redacted from every log line. Visitor IPs must never be logged (§8).
 * Note: pino redaction only applies to object properties, so never interpolate
 * IPs into log *messages* either.
 */
export const REDACT_PATHS = [
  'ip',
  'ips',
  'remoteAddress',
  'remotePort',
  'req.ip',
  'req.ips',
  'req.remoteAddress',
  'req.remotePort',
  'req.headers["x-forwarded-for"]',
  'req.headers["x-real-ip"]',
  'req.headers.cookie',
  'req.headers.authorization',
  'headers["x-forwarded-for"]',
  'headers["x-real-ip"]',
  'headers.cookie',
];

export function createLogger(config: Pick<Config, 'LOG_LEVEL' | 'NODE_ENV'>): Logger {
  return pino({
    level: config.LOG_LEVEL,
    base: { app: 'websec-check' },
    redact: { paths: REDACT_PATHS, censor: '[redacted]' },
  });
}
