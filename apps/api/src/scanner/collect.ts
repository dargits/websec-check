import { request as playwrightRequest, type BrowserContext, type Response as PwResponse } from 'playwright';
import type { Config } from '../config.js';
import { EgressProxy, SCAN_MAX_BYTES, SCAN_MAX_CONNECTIONS } from '../security/egress-proxy.js';
import { normalizeHostname, type PolicyOptions } from '../security/url-policy.js';
import type { BrowserPool } from './browser.js';
import {
  truncateEvidence,
  type CookieEvidence,
  type HttpRedirectEvidence,
  type ScanEvidence,
  type ScriptEvidence,
  type SubresourceEvidence,
} from './types.js';

export class ScanFailureError extends Error {
  constructor(
    public readonly code: string,
    public readonly vietnameseMessage: string,
    public readonly blockedRequests = 0,
  ) {
    super(vietnameseMessage);
    this.name = 'ScanFailureError';
  }
}

const CERT_ERROR_RE =
  /ERR_CERT_|ERR_SSL_|ERR_TLS_|ERR_BAD_SSL_CLIENT_AUTH_CERT|SEC_ERROR_|SSL_ERROR_|certificate/i;
const DNS_ERROR_RE = /ERR_NAME_NOT_RESOLVED|ERR_NAME_RESOLUTION_FAILED|ENOTFOUND|EAI_AGAIN/i;
const TIMEOUT_ERROR_RE = /Timeout|ERR_TIMED_OUT|ERR_CONNECTION_TIMED_OUT/i;
const PROXY_BLOCK_RE = /ERR_TUNNEL_CONNECTION_FAILED|ERR_PROXY_CONNECTION_FAILED|403/i;

/**
 * Parse a single `Set-Cookie` header into metadata ONLY — the cookie value is
 * immediately discarded and never stored (§5.2, §8).
 */
export function parseSetCookieHeader(raw: string, fallbackDomain: string): CookieEvidence | null {
  const parts = raw.split(';').map((p) => p.trim());
  const first = parts[0];
  if (!first) return null;
  const eq = first.indexOf('=');
  if (eq <= 0) return null;
  const name = first.slice(0, eq).trim();
  if (!name) return null;

  let domain = fallbackDomain;
  let secure = false;
  let httpOnly = false;
  let sameSite: CookieEvidence['sameSite'] = '';

  for (const attr of parts.slice(1)) {
    const lower = attr.toLowerCase();
    if (lower === 'secure') {
      secure = true;
    } else if (lower === 'httponly') {
      httpOnly = true;
    } else if (lower.startsWith('domain=')) {
      const d = attr.slice(7).trim().replace(/^\./, '').toLowerCase();
      if (d) domain = d;
    } else if (lower.startsWith('samesite=')) {
      const val = attr.slice(9).trim().toLowerCase();
      if (val === 'strict') sameSite = 'Strict';
      else if (val === 'lax') sameSite = 'Lax';
      else if (val === 'none') sameSite = 'None';
    }
  }
  return { name, domain, secure, httpOnly, sameSite };
}

/** Rough same-site check: identical hostname or sharing the same registrable suffix. */
export function isThirdPartyHost(pageHost: string, resourceHost: string): boolean {
  const a = pageHost.toLowerCase().replace(/\.+$/, '');
  const b = resourceHost.toLowerCase().replace(/\.+$/, '');
  if (!b || a === b) return false;
  // IP literals must match exactly
  if (/^[\d.:[\]]+$/.test(a) || /^[\d.:[\]]+$/.test(b)) return a !== b;
  const baseOf = (h: string): string => {
    const labels = h.split('.');
    if (labels.length <= 2) return h;
    const last2 = labels.slice(-2).join('.');
    const multiPartTlds = new Set([
      'co.uk',
      'org.uk',
      'com.vn',
      'net.vn',
      'org.vn',
      'edu.vn',
      'gov.vn',
      'id.vn',
      'com.au',
      'co.jp',
    ]);
    if (multiPartTlds.has(last2) && labels.length >= 3) {
      return labels.slice(-3).join('.');
    }
    return last2;
  };
  return baseOf(a) !== baseOf(b);
}

async function checkHttpToHttpsRedirect(
  httpsUrl: URL,
  proxyPort: number,
  config: Config,
): Promise<HttpRedirectEvidence> {
  const httpPort = config.TEST_HTTP_REDIRECT_PORT ?? 80;
  const hostPart = httpsUrl.hostname.includes(':') ? `[${httpsUrl.hostname}]` : httpsUrl.hostname;
  const portSuffix = httpPort === 80 ? '' : `:${httpPort}`;
  const target = `http://${hostPart}${portSuffix}/`;

  const reqCtx = await playwrightRequest.newContext({
    proxy: { server: `http://127.0.0.1:${proxyPort}`, bypass: '<-loopback>' },
    ignoreHTTPSErrors: false,
    timeout: 5_000,
  });
  try {
    const res = await reqCtx.get(target, { maxRedirects: 0, failOnStatusCode: false });
    const status = res.status();
    const location = res.headers()['location'];
    const isRedirect = status === 301 || status === 302 || status === 307 || status === 308;
    const redirectedToHttps = isRedirect && typeof location === 'string' && /^https:\/\//i.test(location);
    return { checked: true, redirectedToHttps, status, location };
  } catch {
    return { checked: true, redirectedToHttps: false };
  } finally {
    await reqCtx.dispose().catch(() => undefined);
  }
}

function buildRedirectChain(finalResponse: PwResponse): { url: string; status: number }[] {
  const chain: { url: string; status: number }[] = [];
  let req = finalResponse.request().redirectedFrom();
  const seen = new Set<object>();
  while (req && !seen.has(req)) {
    seen.add(req);
    chain.push({ url: req.url(), status: 300 });
    req = req.redirectedFrom();
  }
  chain.reverse();
  return chain;
}

export interface CollectOptions {
  url: string;
  pool: BrowserPool;
  policy: PolicyOptions;
  config: Config;
}

/**
 * Load `url` in a fresh BrowserContext behind a dedicated per-scan EgressProxy
 * and collect all passive security evidence (§5.1–§5.2).
 */
export async function collectEvidence(opts: CollectOptions): Promise<ScanEvidence> {
  const startedAt = Date.now();
  const parsedRequested = new URL(opts.url);

  const scanProxy = new EgressProxy({
    policy: opts.policy,
    maxConnections: SCAN_MAX_CONNECTIONS,
    maxBytes: SCAN_MAX_BYTES,
  });
  const proxyPort = await scanProxy.listen(0);

  const holder: { ctx: BrowserContext | null } = { ctx: null };
  let hardTimer: NodeJS.Timeout | null = null;

  const hardTimeout = new Promise<never>((_resolve, reject) => {
    hardTimer = setTimeout(() => {
      reject(
        new ScanFailureError(
          'SCAN_TIMEOUT',
          'Quá thời gian quét tối đa. Trang web phản hồi quá chậm.',
          scanProxy.stats.blocked,
        ),
      );
    }, opts.config.SCAN_TIMEOUT_MS);
  });

  const run = async (): Promise<ScanEvidence> => {
    const ctx = await opts.pool.newContext(proxyPort);
    holder.ctx = ctx;
    const page = await ctx.newPage();

    const subresources: SubresourceEvidence[] = [];
    const redirectStatuses = new Map<string, number>();
    const consoleSamples: string[] = [];
    let consoleErrorCount = 0;

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrorCount += 1;
        if (consoleSamples.length < 5) {
          consoleSamples.push(truncateEvidence(msg.text(), 200));
        }
      }
    });

    page.on('pageerror', (err) => {
      consoleErrorCount += 1;
      if (consoleSamples.length < 5) {
        consoleSamples.push(truncateEvidence(err.message, 200));
      }
    });

    page.on('response', (res) => {
      const req = res.request();
      if (req.isNavigationRequest() && req.frame() === page.mainFrame()) {
        if (res.status() >= 300 && res.status() < 400) {
          redirectStatuses.set(req.url(), res.status());
        }
        return;
      }
      if (subresources.length < 300) {
        try {
          const u = new URL(req.url());
          subresources.push({
            url: req.url(),
            resourceType: req.resourceType(),
            scheme: u.protocol,
            host: u.hostname,
            failed: res.status() >= 400,
            blocked: res.status() === 403 && scanProxy.stats.blocked > 0,
          });
        } catch {
          // ignore non-standard URLs
        }
      }
    });

    page.on('requestfailed', (req) => {
      if (req.isNavigationRequest() && req.frame() === page.mainFrame()) return;
      if (subresources.length < 300) {
        try {
          const u = new URL(req.url());
          const errText = req.failure()?.errorText ?? '';
          subresources.push({
            url: req.url(),
            resourceType: req.resourceType(),
            scheme: u.protocol,
            host: u.hostname,
            failed: true,
            blocked: PROXY_BLOCK_RE.test(errText) || scanProxy.stats.blocked > 0,
          });
        } catch {
          // ignore
        }
      }
    });

    let mainResponse: PwResponse | null;
    try {
      mainResponse = await page.goto(opts.url, {
        waitUntil: 'load',
        timeout: Math.min(15_000, opts.config.SCAN_TIMEOUT_MS - 2_000),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);

      if (scanProxy.stats.limitExceeded) {
        throw new ScanFailureError(
          'LIMIT_EXCEEDED',
          scanProxy.stats.limitExceeded === 'bytes'
            ? 'Trang web vượt quá giới hạn dung lượng tối đa (15 MB) cho mỗi lượt quét.'
            : 'Trang web tạo quá nhiều kết nối mạng (tối đa 150 kết nối) cho mỗi lượt quét.',
          scanProxy.stats.blocked,
        );
      }

      if (CERT_ERROR_RE.test(msg)) {
        // Record TLS certificate failure as a finding and still return a result (§5.2).
        return {
          requestedUrl: opts.url,
          finalUrl: opts.url,
          statusCode: null,
          redirectChain: [],
          headers: {},
          tls: { isHttps: parsedRequested.protocol === 'https:', certError: truncateEvidence(msg, 200) },
          httpRedirect: { checked: false, redirectedToHttps: false },
          cookies: [],
          subresources,
          scripts: [],
          consoleErrors: { count: consoleErrorCount, samples: consoleSamples },
          blockedRequests: scanProxy.stats.blocked,
          durationMs: Date.now() - startedAt,
        };
      }

      if (scanProxy.stats.blocked > 0 && PROXY_BLOCK_RE.test(msg)) {
        throw new ScanFailureError(
          'BLOCKED_BY_POLICY',
          'Yêu cầu (hoặc đích chuyển hướng) bị chặn bởi chính sách bảo mật mạng nội bộ.',
          scanProxy.stats.blocked,
        );
      }
      if (DNS_ERROR_RE.test(msg)) {
        throw new ScanFailureError(
          'DNS_ERROR',
          'Không phân giải được tên miền (DNS).',
          scanProxy.stats.blocked,
        );
      }
      if (TIMEOUT_ERROR_RE.test(msg)) {
        throw new ScanFailureError(
          'SCAN_TIMEOUT',
          'Hết thời gian chờ kết nối tới trang web.',
          scanProxy.stats.blocked,
        );
      }
      throw new ScanFailureError(
        'NAVIGATION_FAILED',
        'Không thể tải trang web. Hãy kiểm tra lại địa chỉ hoặc thử lại sau.',
        scanProxy.stats.blocked,
      );
    }

    if (scanProxy.stats.limitExceeded) {
      throw new ScanFailureError(
        'LIMIT_EXCEEDED',
        scanProxy.stats.limitExceeded === 'bytes'
          ? 'Trang web vượt quá giới hạn dung lượng tối đa (15 MB) cho mỗi lượt quét.'
          : 'Trang web tạo quá nhiều kết nối mạng (tối đa 150 kết nối) cho mỗi lượt quét.',
        scanProxy.stats.blocked,
      );
    }

    if (!mainResponse) {
      throw new ScanFailureError(
        'NAVIGATION_FAILED',
        'Máy chủ không trả về phản hồi hợp lệ.',
        scanProxy.stats.blocked,
      );
    }

    // If the main navigation ended on a proxy 403 for a host that our egress
    // proxy blocked (e.g. plain-HTTP 302 redirect to 169.254.169.254), report
    // it as blocked by policy rather than scoring the proxy's own 403 response.
    if (mainResponse.status() === 403 && scanProxy.stats.blocked > 0) {
      const landedHost = normalizeHostname(new URL(page.url()).hostname);
      if (scanProxy.stats.blockedHosts.includes(landedHost)) {
        throw new ScanFailureError(
          'BLOCKED_BY_POLICY',
          'Đích truy cập (hoặc đích chuyển hướng) bị chặn bởi chính sách bảo mật mạng nội bộ.',
          scanProxy.stats.blocked,
        );
      }
    }

    // Wait up to 3s of network idle after load (§5.1).
    await page.waitForLoadState('networkidle', { timeout: 3_000 }).catch(() => undefined);

    const finalUrl = page.url();
    const parsedFinal = new URL(finalUrl);
    const isHttps = parsedFinal.protocol === 'https:';

    const headers: Record<string, string> = {};
    const rawSetCookies: string[] = [];
    for (const { name, value } of await mainResponse.headersArray()) {
      const lower = name.toLowerCase();
      if (lower === 'set-cookie') {
        rawSetCookies.push(value);
      } else if (headers[lower]) {
        headers[lower] = `${headers[lower]}, ${value}`;
      } else {
        headers[lower] = value;
      }
    }

    const redirectChain = buildRedirectChain(mainResponse).map((hop) => ({
      url: hop.url,
      status: redirectStatuses.get(hop.url) ?? hop.status,
    }));

    // Collect cookies (metadata only, NEVER values).
    const cookieMap = new Map<string, CookieEvidence>();
    for (const raw of rawSetCookies) {
      const parsed = parseSetCookieHeader(raw, parsedFinal.hostname);
      if (parsed) cookieMap.set(`${parsed.domain}:${parsed.name}`, parsed);
    }
    const ctxCookies = await ctx.cookies();
    for (const c of ctxCookies) {
      const domain = c.domain.replace(/^\./, '').toLowerCase();
      const key = `${domain}:${c.name}`;
      if (!cookieMap.has(key)) {
        cookieMap.set(key, {
          name: c.name,
          domain,
          secure: c.secure,
          httpOnly: c.httpOnly,
          sameSite:
            c.sameSite === 'Strict' || c.sameSite === 'Lax' || c.sameSite === 'None' ? c.sameSite : '',
        });
      }
    }

    // Collect <script src> elements and SRI attribute (read-only).
    const rawScripts = await page
      .evaluate<{ src: string; hasIntegrity: boolean }[]>(
        "Array.from(document.querySelectorAll('script[src]')).map(el => ({ src: el.src || el.getAttribute('src') || '', hasIntegrity: Boolean(el.getAttribute('integrity') && el.getAttribute('integrity').trim()) }))",
      )
      .catch(() => [] as { src: string; hasIntegrity: boolean }[]);

    const scripts: ScriptEvidence[] = [];
    for (const s of rawScripts) {
      if (!s.src) continue;
      try {
        const u = new URL(s.src, finalUrl);
        scripts.push({
          src: u.href,
          host: u.hostname,
          hasIntegrity: s.hasIntegrity,
          isThirdParty: isThirdPartyHost(parsedFinal.hostname, u.hostname),
        });
      } catch {
        // ignore unparseable src
      }
    }

    // HTTP → HTTPS redirect check (§5.2)
    let httpRedirect: HttpRedirectEvidence = { checked: false, redirectedToHttps: false };
    if (parsedRequested.protocol === 'https:') {
      httpRedirect = await checkHttpToHttpsRedirect(parsedRequested, proxyPort, opts.config);
    }

    return {
      requestedUrl: opts.url,
      finalUrl,
      statusCode: mainResponse.status(),
      redirectChain,
      headers,
      tls: { isHttps },
      httpRedirect,
      cookies: [...cookieMap.values()],
      subresources,
      scripts,
      consoleErrors: { count: consoleErrorCount, samples: consoleSamples },
      blockedRequests: scanProxy.stats.blocked,
      durationMs: Date.now() - startedAt,
    };
  };

  try {
    return await Promise.race([run(), hardTimeout]);
  } finally {
    if (hardTimer) clearTimeout(hardTimer);
    if (holder.ctx) await holder.ctx.close().catch(() => undefined);
    await scanProxy.close().catch(() => undefined);
  }
}
