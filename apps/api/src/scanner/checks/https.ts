import type { Finding } from '@websec/shared';
import { FINDING_COPY } from '../fixes.js';
import { truncateEvidence, type ScanEvidence } from '../types.js';

const HSTS_SIX_MONTHS = 15_552_000;

export function parseHsts(header: string | undefined): {
  present: boolean;
  maxAge: number | null;
  includeSubDomains: boolean;
} {
  if (!header || !header.trim()) {
    return { present: false, maxAge: null, includeSubDomains: false };
  }
  const directives = header
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean);
  let maxAge: number | null = null;
  let includeSubDomains = false;
  for (const dir of directives) {
    const lower = dir.toLowerCase();
    if (lower === 'includesubdomains') {
      includeSubDomains = true;
      continue;
    }
    const m = /^max-age\s*=\s*"?(\d+)"?$/i.exec(dir);
    if (m && m[1]) {
      maxAge = Number(m[1]);
    }
  }
  return { present: maxAge !== null, maxAge, includeSubDomains };
}

/** HTTPS group checks (25 points total). */
export function checkHttps(evidence: ScanEvidence): Finding[] {
  const findings: Finding[] = [];

  // 1. https.enabled (10)
  const httpsOk = evidence.tls.isHttps && !evidence.tls.certError;
  findings.push({
    id: 'https.enabled',
    group: 'https',
    status: httpsOk ? 'pass' : 'fail',
    severity: httpsOk ? 'info' : 'high',
    points: httpsOk ? 10 : 0,
    maxPoints: 10,
    title: httpsOk
      ? 'Website sử dụng HTTPS với chứng chỉ hợp lệ'
      : evidence.tls.certError
        ? 'Chứng chỉ HTTPS (TLS) không hợp lệ'
        : 'Website không sử dụng HTTPS',
    why: FINDING_COPY['https.enabled']!.why,
    evidence: evidence.tls.certError
      ? truncateEvidence(evidence.tls.certError)
      : truncateEvidence(evidence.finalUrl),
    fix: httpsOk ? undefined : FINDING_COPY['https.enabled']!.fix,
  });

  // 2. https.redirect (5)
  const startedHttpAndUpgraded =
    evidence.requestedUrl.startsWith('http://') && evidence.finalUrl.startsWith('https://');
  const redirectOk =
    startedHttpAndUpgraded || (evidence.httpRedirect.checked && evidence.httpRedirect.redirectedToHttps);
  const redirectEvidence = startedHttpAndUpgraded
    ? `${evidence.requestedUrl} → ${evidence.finalUrl}`
    : evidence.httpRedirect.checked
      ? evidence.httpRedirect.status
        ? `HTTP ${evidence.httpRedirect.status}${evidence.httpRedirect.location ? ` → ${evidence.httpRedirect.location}` : ''}`
        : 'Không kết nối được cổng 80 hoặc không chuyển hướng'
      : 'Không áp dụng (trang đích không dùng HTTPS)';

  findings.push({
    id: 'https.redirect',
    group: 'https',
    status: redirectOk ? 'pass' : 'fail',
    severity: redirectOk ? 'info' : 'medium',
    points: redirectOk ? 5 : 0,
    maxPoints: 5,
    title: redirectOk ? 'Tự động chuyển hướng HTTP sang HTTPS' : 'Chưa tự động chuyển hướng HTTP sang HTTPS',
    why: FINDING_COPY['https.redirect']!.why,
    evidence: truncateEvidence(redirectEvidence),
    fix: redirectOk ? undefined : FINDING_COPY['https.redirect']!.fix,
  });

  // 3. hsts.present (7) & 4. hsts.subdomains (3)
  const rawHsts = evidence.headers['strict-transport-security'];
  const hsts = parseHsts(rawHsts);

  let hstsPoints = 0;
  let hstsStatus: Finding['status'] = 'fail';
  let hstsTitle = 'Thiếu header Strict-Transport-Security (HSTS)';
  if (httpsOk && hsts.present && hsts.maxAge !== null && hsts.maxAge > 0) {
    if (hsts.maxAge >= HSTS_SIX_MONTHS) {
      hstsPoints = 7;
      hstsStatus = 'pass';
      hstsTitle = 'Đã bật HSTS với thời hạn đủ dài (≥ 6 tháng)';
    } else {
      hstsPoints = 3.5;
      hstsStatus = 'warn';
      hstsTitle = 'Đã bật HSTS nhưng max-age ngắn hơn 6 tháng';
    }
  }

  findings.push({
    id: 'hsts.present',
    group: 'https',
    status: hstsStatus,
    severity: hstsStatus === 'pass' ? 'info' : hstsStatus === 'warn' ? 'low' : 'medium',
    points: hstsPoints,
    maxPoints: 7,
    title: hstsTitle,
    why: FINDING_COPY['hsts.present']!.why,
    evidence: rawHsts ? truncateEvidence(rawHsts) : undefined,
    fix: hstsStatus === 'pass' ? undefined : FINDING_COPY['hsts.present']!.fix,
  });

  const subOk = httpsOk && hsts.present && (hsts.maxAge ?? 0) > 0 && hsts.includeSubDomains;
  findings.push({
    id: 'hsts.subdomains',
    group: 'https',
    status: subOk ? 'pass' : 'warn',
    severity: subOk ? 'info' : 'low',
    points: subOk ? 3 : 0,
    maxPoints: 3,
    title: subOk ? 'HSTS áp dụng cho cả tên miền phụ (includeSubDomains)' : 'HSTS chưa bật includeSubDomains',
    why: FINDING_COPY['hsts.subdomains']!.why,
    evidence: rawHsts ? truncateEvidence(rawHsts) : undefined,
    fix: subOk ? undefined : FINDING_COPY['hsts.subdomains']!.fix,
  });

  return findings;
}
