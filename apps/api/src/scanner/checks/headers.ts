import type { Finding } from '@websec/shared';
import { FINDING_COPY } from '../fixes.js';
import { truncateEvidence, type ScanEvidence } from '../types.js';

/** Parse a Content-Security-Policy header into a map of directive -> tokens. */
export function parseCsp(header: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const part of header.split(';')) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    const name = tokens[0]!.toLowerCase();
    // Per CSP spec, duplicate directives are ignored (first one wins).
    if (!map.has(name)) {
      map.set(name, tokens.slice(1));
    }
  }
  return map;
}

function hasNonceOrHash(tokens: string[]): boolean {
  return tokens.some((t) => /^'(nonce-|sha256-|sha384-|sha512-)/i.test(t));
}

/** Security headers group checks (35 points total). */
export function checkHeaders(evidence: ScanEvidence): Finding[] {
  const findings: Finding[] = [];
  const h = evidence.headers;

  // 1. csp.present (12)
  const rawCsp = h['content-security-policy']?.trim();
  if (!rawCsp) {
    findings.push({
      id: 'csp.present',
      group: 'headers',
      status: 'fail',
      severity: 'high',
      points: 0,
      maxPoints: 12,
      title: 'Thiếu header Content-Security-Policy (CSP)',
      why: FINDING_COPY['csp.present']!.why,
      fix: FINDING_COPY['csp.present']!.fix,
    });
  } else {
    const csp = parseCsp(rawCsp);
    const scriptTokens = csp.get('script-src') ?? csp.get('default-src') ?? [];
    const lowerTokens = scriptTokens.map((t) => t.toLowerCase());
    let points = 12;
    const warnings: string[] = [];

    const hasUnsafeInline = lowerTokens.includes("'unsafe-inline'") && !hasNonceOrHash(scriptTokens);
    const hasWildcard = lowerTokens.includes('*');
    if (hasUnsafeInline || hasWildcard) {
      points -= 4;
      if (hasUnsafeInline) warnings.push("cho phép 'unsafe-inline' không kèm nonce/hash");
      if (hasWildcard) warnings.push("dùng ký tự đại diện '*'");
    }
    if (lowerTokens.includes("'unsafe-eval'")) {
      points -= 2;
      warnings.push("cho phép 'unsafe-eval'");
    }
    points = Math.max(0, points);
    const status: Finding['status'] = points === 12 ? 'pass' : 'warn';

    findings.push({
      id: 'csp.present',
      group: 'headers',
      status,
      severity: status === 'pass' ? 'info' : 'medium',
      points,
      maxPoints: 12,
      title:
        status === 'pass'
          ? 'Đã cấu hình Content-Security-Policy (CSP) chặt chẽ'
          : `Có Content-Security-Policy nhưng còn lỏng lẻo (${warnings.join(', ')})`,
      why: FINDING_COPY['csp.present']!.why,
      evidence: truncateEvidence(rawCsp),
      fix: status === 'pass' ? undefined : FINDING_COPY['csp.present']!.fix,
    });
  }

  // 2. clickjacking (7)
  const xfo = h['x-frame-options']?.trim();
  const xfoValid = xfo !== undefined && /^(deny|sameorigin)$/i.test(xfo);
  const cspMap = rawCsp ? parseCsp(rawCsp) : new Map<string, string[]>();
  const frameAncestors = cspMap.get('frame-ancestors');
  const faValid = frameAncestors !== undefined && frameAncestors.length > 0 && !frameAncestors.includes('*');
  const clickjackingOk = xfoValid || faValid;

  const cjParts: string[] = [];
  if (xfo) cjParts.push(`X-Frame-Options: ${xfo}`);
  if (frameAncestors) cjParts.push(`frame-ancestors ${frameAncestors.join(' ')}`);

  findings.push({
    id: 'clickjacking',
    group: 'headers',
    status: clickjackingOk ? 'pass' : 'fail',
    severity: clickjackingOk ? 'info' : 'medium',
    points: clickjackingOk ? 7 : 0,
    maxPoints: 7,
    title: clickjackingOk
      ? 'Đã có bảo vệ chống clickjacking'
      : 'Thiếu bảo vệ chống clickjacking (X-Frame-Options hoặc CSP frame-ancestors)',
    why: FINDING_COPY['clickjacking']!.why,
    evidence: cjParts.length > 0 ? truncateEvidence(cjParts.join(' | ')) : undefined,
    fix: clickjackingOk ? undefined : FINDING_COPY['clickjacking']!.fix,
  });

  // 3. nosniff (5)
  const xcto = h['x-content-type-options']?.trim();
  const nosniffOk = xcto?.toLowerCase() === 'nosniff';
  findings.push({
    id: 'nosniff',
    group: 'headers',
    status: nosniffOk ? 'pass' : 'fail',
    severity: nosniffOk ? 'info' : 'medium',
    points: nosniffOk ? 5 : 0,
    maxPoints: 5,
    title: nosniffOk
      ? 'Đã bật X-Content-Type-Options: nosniff'
      : 'Thiếu header X-Content-Type-Options: nosniff',
    why: FINDING_COPY['nosniff']!.why,
    evidence: xcto ? truncateEvidence(xcto) : undefined,
    fix: nosniffOk ? undefined : FINDING_COPY['nosniff']!.fix,
  });

  // 4. referrer (4)
  const rp = h['referrer-policy']?.trim();
  const rpTokens = rp
    ? rp
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    : [];
  const effectiveRp = rpTokens.at(-1);
  const rpOk = effectiveRp !== undefined && effectiveRp !== 'unsafe-url';
  findings.push({
    id: 'referrer',
    group: 'headers',
    status: rpOk ? 'pass' : 'fail',
    severity: rpOk ? 'info' : 'low',
    points: rpOk ? 4 : 0,
    maxPoints: 4,
    title: rpOk
      ? 'Đã cấu hình Referrer-Policy an toàn'
      : effectiveRp === 'unsafe-url'
        ? 'Referrer-Policy đang đặt giá trị không an toàn (unsafe-url)'
        : 'Thiếu header Referrer-Policy',
    why: FINDING_COPY['referrer']!.why,
    evidence: rp ? truncateEvidence(rp) : undefined,
    fix: rpOk ? undefined : FINDING_COPY['referrer']!.fix,
  });

  // 5. permissions (4)
  const pp = h['permissions-policy']?.trim();
  const ppOk = Boolean(pp);
  findings.push({
    id: 'permissions',
    group: 'headers',
    status: ppOk ? 'pass' : 'warn',
    severity: ppOk ? 'info' : 'low',
    points: ppOk ? 4 : 0,
    maxPoints: 4,
    title: ppOk ? 'Đã cấu hình Permissions-Policy' : 'Thiếu header Permissions-Policy',
    why: FINDING_COPY['permissions']!.why,
    evidence: pp ? truncateEvidence(pp) : undefined,
    fix: ppOk ? undefined : FINDING_COPY['permissions']!.fix,
  });

  // 6. coop (3)
  const coop = h['cross-origin-opener-policy']?.trim();
  const coopLower = coop?.toLowerCase();
  const coopOk = Boolean(coopLower) && coopLower !== 'unsafe-none';
  const coopUnsafe = coopLower === 'unsafe-none';
  findings.push({
    id: 'coop',
    group: 'headers',
    status: coopOk ? 'pass' : 'warn',
    severity: coopOk ? 'info' : 'low',
    points: coopOk ? 3 : 0,
    maxPoints: 3,
    title: coopOk
      ? 'Đã cấu hình Cross-Origin-Opener-Policy (COOP)'
      : coopUnsafe
        ? 'Cross-Origin-Opener-Policy đang đặt unsafe-none'
        : 'Thiếu header Cross-Origin-Opener-Policy (COOP)',
    why: FINDING_COPY['coop']!.why,
    evidence: coop ? truncateEvidence(coop) : undefined,
    fix: coopOk ? undefined : FINDING_COPY['coop']!.fix,
  });

  return findings;
}
