import { z } from 'zod';

const bool = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((v) => v === 'true' || v === '1');

const boolDefaultTrue = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((v) => v !== 'false' && v !== '0');

const intIn = (def: number, min: number, max: number) =>
  z.coerce.number().int().min(min).max(max).default(def);

const portList = z
  .string()
  .default('80,443')
  .transform((s, ctx) => {
    const ports = s
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .map(Number);
    if (ports.length === 0 || ports.some((p) => !Number.isInteger(p) || p < 1 || p > 65535)) {
      ctx.addIssue({ code: 'custom', message: 'ALLOWED_PORTS must be a comma-separated list of ports' });
      return z.NEVER;
    }
    return ports;
  });

const hostList = z
  .string()
  .default('')
  .transform((s) =>
    s
      .split(',')
      .map((h) =>
        h
          .trim()
          .toLowerCase()
          .replace(/^\.+|\.+$/g, ''),
      )
      .filter(Boolean),
  );

const trustProxy = z
  .string()
  .default('loopback, uniquelocal')
  .transform((s): string | false => {
    const trimmed = s.trim();
    if (!trimmed || trimmed.toLowerCase() === 'false') return false;
    return trimmed;
  });

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: intIn(3001, 0, 65535),
  HOST: z.string().default('0.0.0.0'),
  SCAN_CONCURRENCY: intIn(1, 1, 8),
  QUEUE_MAX: intIn(20, 1, 1000),
  SCAN_TIMEOUT_MS: intIn(25_000, 5_000, 120_000),
  RESULT_TTL_HOURS: intIn(24, 1, 24 * 7),
  RESULT_CACHE_TTL_MINUTES: intIn(10, 0, 24 * 60),
  EGRESS_PROXY_PORT: intIn(3128, 0, 65535),
  ALLOWED_PORTS: portList,
  BLOCKED_HOSTS: hostList,
  PUBLIC_BASE_URL: z.string().url().default('https://websec.shyit.id.vn'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  /**
   * Express `trust proxy` setting. Default `loopback, uniquelocal` trusts the
   * host Nginx reaching the container over the Docker bridge (172.16/12 etc.).
   * Empty string disables trusting X-Forwarded-For completely.
   */
  TRUST_PROXY: trustProxy,
  /** Directory with the built SPA (index.html). Optional; static serving is skipped if missing. */
  WEB_DIST_DIR: z.string().optional(),
  /** Directory with DB-IP Lite .mmdb files. */
  GEOIP_DIR: z.string().optional(),
  /** Keep Chromium OS sandbox enabled (default true). Disabling is dev-only and refused in production. */
  CHROMIUM_SANDBOX: boolDefaultTrue,
  // ---- Test-only switches (rejected outside NODE_ENV=test) ----
  SSRF_TEST_ALLOW_LOOPBACK: bool,
  TEST_IGNORE_HTTPS_ERRORS: bool,
  TEST_HTTP_REDIRECT_PORT: z.coerce.number().int().min(1).max(65535).optional(),
});

export type Config = z.infer<typeof EnvSchema>;

/**
 * Parse and validate configuration from an env object. Throws on invalid config
 * (fail fast at startup).
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid configuration: ${issues}`);
  }
  const cfg = parsed.data;
  if (cfg.NODE_ENV === 'production' && !cfg.CHROMIUM_SANDBOX) {
    throw new Error(
      'Refusing to start: CHROMIUM_SANDBOX=false is for development only and is not allowed in production',
    );
  }
  if (cfg.NODE_ENV !== 'test') {
    const testOnly: (keyof Config)[] = [];
    if (cfg.SSRF_TEST_ALLOW_LOOPBACK) testOnly.push('SSRF_TEST_ALLOW_LOOPBACK');
    if (cfg.TEST_IGNORE_HTTPS_ERRORS) testOnly.push('TEST_IGNORE_HTTPS_ERRORS');
    if (cfg.TEST_HTTP_REDIRECT_PORT !== undefined) testOnly.push('TEST_HTTP_REDIRECT_PORT');
    if (testOnly.length > 0) {
      throw new Error(
        `Refusing to start: ${testOnly.join(', ')} may only be set when NODE_ENV=test (current: ${cfg.NODE_ENV})`,
      );
    }
  }
  return cfg;
}
