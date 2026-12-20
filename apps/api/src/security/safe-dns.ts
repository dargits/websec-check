/**
 * Layer 2 of the SSRF defense (§6): resolve a hostname and validate EVERY
 * returned address. If any address fails the policy, or resolution fails, the
 * host is rejected.
 */
import dns from 'node:dns';
import { checkHostname, checkIp, ipLiteralOf, type PolicyOptions, type Rejection } from './url-policy.js';

export interface ResolvedAddress {
  address: string;
  family: 4 | 6;
}

export type Resolver = (hostname: string) => Promise<ResolvedAddress[]>;

export const systemResolver: Resolver = async (hostname) => {
  const results = await dns.promises.lookup(hostname, { all: true, verbatim: true });
  return results.map((r) => ({ address: r.address, family: r.family === 6 ? 6 : 4 }));
};

/**
 * Injecting a custom resolver is only allowed in tests. Production code always
 * uses the system resolver.
 */
export function pickResolver(custom: Resolver | undefined): Resolver {
  if (!custom) return systemResolver;
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Custom DNS resolvers may only be injected when NODE_ENV=test');
  }
  return custom;
}

export type DnsVerdict = { ok: true; addresses: ResolvedAddress[] } | (Rejection & { dnsFailed?: boolean });

/**
 * Validate the hostname (name rules), then resolve it and validate every address.
 * `hostname` must already be normalized (see normalizeHostname).
 */
export async function resolveAndValidate(
  hostname: string,
  opts: PolicyOptions,
  resolver: Resolver = systemResolver,
): Promise<DnsVerdict> {
  const nameVerdict = checkHostname(hostname, opts);
  if (!nameVerdict.ok) return nameVerdict;

  const literal = ipLiteralOf(hostname);
  if (literal) {
    return { ok: true, addresses: [{ address: literal, family: literal.includes(':') ? 6 : 4 }] };
  }

  let addresses: ResolvedAddress[];
  try {
    addresses = await resolver(hostname);
  } catch {
    return {
      ok: false,
      code: 'URL_NOT_ALLOWED',
      reason: 'Không phân giải được tên miền (DNS).',
      dnsFailed: true,
    };
  }
  if (addresses.length === 0) {
    return { ok: false, code: 'URL_NOT_ALLOWED', reason: 'Tên miền không có địa chỉ IP.', dnsFailed: true };
  }
  for (const a of addresses) {
    const v = checkIp(a.address, opts);
    if (!v.ok) {
      return {
        ok: false,
        code: 'URL_NOT_ALLOWED',
        reason: 'Tên miền trỏ tới địa chỉ IP nội bộ hoặc dành riêng, không được phép quét.',
      };
    }
  }
  return { ok: true, addresses };
}
