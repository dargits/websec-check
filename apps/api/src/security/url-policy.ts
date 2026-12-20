/**
 * Layer 1 of the SSRF defense (§6): pure URL / hostname / IP validation.
 *
 * Design: allowlist, not denylist. An address is allowed only if ipaddr.js
 * classifies it as plain public `unicast` (and, for IPv6, it also lies inside
 * the global unicast block 2000::/3). Everything else — loopback, private,
 * link-local, CGNAT, multicast, reserved, NAT64, 6to4, Teredo, IPv4-compatible
 * IPv6, documentation ranges... — is rejected.
 *
 * This module performs no I/O. DNS validation lives in safe-dns.ts and the
 * real enforcement point is egress-proxy.ts.
 */
import ipaddr from 'ipaddr.js';

export const MAX_URL_LENGTH = 2048;

export interface PolicyOptions {
  allowedPorts: readonly number[];
  /** Operator denylist, matched as domain suffix. Lowercase, no leading/trailing dots. */
  blockedHosts: readonly string[];
  /** Test-only (NODE_ENV=test): allow loopback addresses and the name `localhost`. */
  allowLoopback: boolean;
}

export type RejectCode = 'INVALID_URL' | 'URL_NOT_ALLOWED';

export interface Rejection {
  ok: false;
  code: RejectCode;
  /** Vietnamese, safe to show to users. */
  reason: string;
}

export interface UrlAccepted {
  ok: true;
  url: URL;
  /** Normalized hostname: lowercase, no brackets, no trailing dot. */
  hostname: string;
  port: number;
  /** Set when the host is an IP literal (already validated). */
  ip: string | null;
}

export type UrlVerdict = UrlAccepted | Rejection;
export type Verdict = { ok: true } | Rejection;

/** Always blocked, regardless of classification (cloud metadata endpoints). */
const EXPLICIT_DENY = new Set(['169.254.169.254', 'fd00:ec2::254', '100.100.100.200', 'fd00:ec2::23']);

const BLOCKED_SUFFIXES = ['localhost', 'local', 'internal', 'localdomain', 'home.arpa', 'lan', 'intranet'];

const GLOBAL_UNICAST_V6 = ipaddr.IPv6.parseCIDR('2000::/3');

const reject = (code: RejectCode, reason: string): Rejection => ({ ok: false, code, reason });
const notAllowed = (reason: string) => reject('URL_NOT_ALLOWED', reason);

const RANGE_REASON_VI: Record<string, string> = {
  loopback: 'Địa chỉ loopback (chính máy chủ) không được phép quét.',
  private: 'Địa chỉ mạng nội bộ (private) không được phép quét.',
  linkLocal: 'Địa chỉ link-local không được phép quét.',
  uniqueLocal: 'Địa chỉ mạng nội bộ IPv6 không được phép quét.',
  carrierGradeNat: 'Địa chỉ CGNAT nội bộ của nhà mạng không được phép quét.',
  unspecified: 'Địa chỉ không xác định (0.0.0.0 / ::) không được phép quét.',
  multicast: 'Địa chỉ multicast không được phép quét.',
  broadcast: 'Địa chỉ broadcast không được phép quét.',
};

/** Normalize a hostname as produced by WHATWG URL (or a CONNECT authority). */
export function normalizeHostname(host: string): string {
  let h = host.trim().toLowerCase();
  if (h.startsWith('[') && h.endsWith(']')) h = h.slice(1, -1);
  return h.replace(/\.+$/, '');
}

/** Returns the IP if `host` (normalized) is an IP literal in canonical form, else null. */
export function ipLiteralOf(host: string): string | null {
  if (host.includes(':')) return ipaddr.IPv6.isValid(host) ? host : null;
  return ipaddr.IPv4.isValidFourPartDecimal(host) ? host : null;
}

/**
 * Validate a single IP address (from a literal or from DNS).
 * IPv4-mapped IPv6 (::ffff:a.b.c.d) is unwrapped and checked as IPv4.
 */
export function checkIp(address: string, opts: Pick<PolicyOptions, 'allowLoopback'>): Verdict {
  let addr: ipaddr.IPv4 | ipaddr.IPv6;
  try {
    addr = ipaddr.parse(address);
  } catch {
    return notAllowed('Địa chỉ IP không hợp lệ.');
  }
  if (addr.kind() === 'ipv6' && (addr as ipaddr.IPv6).isIPv4MappedAddress()) {
    addr = (addr as ipaddr.IPv6).toIPv4Address();
  }
  const canonical = addr.toNormalizedString();
  const short = addr.kind() === 'ipv6' ? (addr as ipaddr.IPv6).toString() : canonical;
  if (EXPLICIT_DENY.has(short) || EXPLICIT_DENY.has(canonical)) {
    return notAllowed('Địa chỉ dịch vụ metadata của cloud không được phép quét.');
  }
  const range = addr.range();
  if (range === 'loopback' && opts.allowLoopback) return { ok: true };
  if (range !== 'unicast') {
    return notAllowed(
      RANGE_REASON_VI[range] ?? 'Địa chỉ IP thuộc dải đặc biệt/dành riêng, không được phép quét.',
    );
  }
  if (addr.kind() === 'ipv6' && !(addr as ipaddr.IPv6).match(GLOBAL_UNICAST_V6)) {
    return notAllowed('Địa chỉ IPv6 không thuộc dải công khai toàn cầu, không được phép quét.');
  }
  return { ok: true };
}

export function checkPort(port: number, opts: Pick<PolicyOptions, 'allowedPorts'>): Verdict {
  if (!opts.allowedPorts.includes(port)) {
    return notAllowed(`Chỉ cho phép cổng ${opts.allowedPorts.join(', ')}.`);
  }
  return { ok: true };
}

/**
 * Validate a hostname (normalized). IP literals are validated as IPs; names are
 * checked against the name rules. DNS is NOT consulted here.
 */
export function checkHostname(hostname: string, opts: PolicyOptions): Verdict {
  if (!hostname) return reject('INVALID_URL', 'Thiếu tên miền.');
  const ip = ipLiteralOf(hostname);
  if (ip) return checkIp(ip, opts);

  if (opts.allowLoopback && hostname === 'localhost') return { ok: true };

  if (!/^[a-z0-9.-]+$/.test(hostname) || hostname.includes('..')) {
    return reject('INVALID_URL', 'Tên miền không hợp lệ.');
  }
  if (!hostname.includes('.')) {
    return notAllowed('Tên máy nội bộ (không có tên miền đầy đủ) không được phép quét.');
  }
  for (const suffix of BLOCKED_SUFFIXES) {
    if (hostname === suffix || hostname.endsWith(`.${suffix}`)) {
      return notAllowed('Tên miền nội bộ/dành riêng không được phép quét.');
    }
  }
  // A name whose last label is all digits would be an IPv4 form that WHATWG did not
  // normalize (should not happen) — refuse rather than guess.
  const last = hostname.split('.').pop() ?? '';
  if (/^(0x[0-9a-f]*|\d+)$/.test(last)) {
    return reject('INVALID_URL', 'Tên miền không hợp lệ.');
  }
  for (const blocked of opts.blockedHosts) {
    if (hostname === blocked || hostname.endsWith(`.${blocked}`)) {
      return notAllowed('Tên miền này nằm trong danh sách chặn của quản trị viên.');
    }
  }
  return { ok: true };
}

/**
 * Add `https://` if the user typed a bare host such as `example.com/path` or
 * `example.com:443`. Real schemes (including `javascript:`) are left untouched
 * so they get rejected.
 */
export function withDefaultScheme(input: string): string {
  const s = input.trim();
  const looksLikeScheme = /^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[^:/?#]+:\d+(?:[/?#]|$)/.test(s);
  return looksLikeScheme ? s : `https://${s}`;
}

/** Full Layer-1 validation of user input. */
export function checkUrl(input: string, opts: PolicyOptions): UrlVerdict {
  if (typeof input !== 'string' || input.trim() === '') return reject('INVALID_URL', 'Vui lòng nhập URL.');
  if (input.length > MAX_URL_LENGTH) return reject('INVALID_URL', 'URL quá dài (tối đa 2048 ký tự).');

  let url: URL;
  try {
    url = new URL(withDefaultScheme(input));
  } catch {
    return reject('INVALID_URL', 'URL không hợp lệ.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return notAllowed('Chỉ hỗ trợ địa chỉ http:// hoặc https://.');
  }
  if (url.username !== '' || url.password !== '') {
    return notAllowed('URL không được chứa tên đăng nhập hoặc mật khẩu.');
  }
  const port = url.port === '' ? (url.protocol === 'https:' ? 443 : 80) : Number(url.port);
  const portVerdict = checkPort(port, opts);
  if (!portVerdict.ok) return portVerdict;

  const hostname = normalizeHostname(url.hostname);
  const hostVerdict = checkHostname(hostname, opts);
  if (!hostVerdict.ok) return hostVerdict;

  url.hash = '';
  return { ok: true, url, hostname, port, ip: ipLiteralOf(hostname) };
}
