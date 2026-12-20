import type { Finding } from '@websec/shared';
import { FINDING_COPY } from '../fixes.js';
import { truncateEvidence, type ScanEvidence } from '../types.js';

const SESSION_COOKIE_RE = /(sess|sid|token|auth|jwt|remember)/i;

function roundPoints(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Cookies group checks (15 points total). Never includes cookie values. */
export function checkCookies(evidence: ScanEvidence): Finding[] {
  const cookies = evidence.cookies;
  const total = cookies.length;

  // 1. cookies.secure (6)
  if (total === 0) {
    return [
      {
        id: 'cookies.secure',
        group: 'cookies',
        status: 'pass',
        severity: 'info',
        points: 6,
        maxPoints: 6,
        title: 'Trang không đặt cookie nào (Secure: đạt)',
        why: FINDING_COPY['cookies.secure']!.why,
      },
      {
        id: 'cookies.httponly',
        group: 'cookies',
        status: 'pass',
        severity: 'info',
        points: 5,
        maxPoints: 5,
        title: 'Không có cookie phiên/đăng nhập cần kiểm tra HttpOnly',
        why: FINDING_COPY['cookies.httponly']!.why,
      },
      {
        id: 'cookies.samesite',
        group: 'cookies',
        status: 'pass',
        severity: 'info',
        points: 4,
        maxPoints: 4,
        title: 'Trang không đặt cookie nào (SameSite: đạt)',
        why: FINDING_COPY['cookies.samesite']!.why,
      },
    ];
  }

  const insecure = cookies.filter((c) => !c.secure);
  const secureRatio = (total - insecure.length) / total;
  const securePoints = roundPoints(6 * secureRatio);
  const secureStatus: Finding['status'] =
    insecure.length === 0 ? 'pass' : securePoints === 0 ? 'fail' : 'warn';

  // 2. cookies.httponly (5) — only session/auth-like cookies are judged
  const sessionCookies = cookies.filter((c) => SESSION_COOKIE_RE.test(c.name));
  const missingHttpOnlySession = sessionCookies.filter((c) => !c.httpOnly);
  const nonSessionWithoutHttpOnly = cookies.filter((c) => !SESSION_COOKIE_RE.test(c.name) && !c.httpOnly);

  let httpOnlyPoints = 5;
  let httpOnlyStatus: Finding['status'] = 'pass';
  let httpOnlyTitle = 'Các cookie phiên đều có thuộc tính HttpOnly';
  let httpOnlyEvidence: string | undefined;

  if (sessionCookies.length === 0) {
    httpOnlyPoints = 5;
    httpOnlyStatus = nonSessionWithoutHttpOnly.length > 0 ? 'info' : 'pass';
    httpOnlyTitle = 'Không phát hiện cookie phiên/đăng nhập thiếu HttpOnly';
    if (nonSessionWithoutHttpOnly.length > 0) {
      httpOnlyEvidence = truncateEvidence(
        `Cookie không phải phiên chưa có HttpOnly (chỉ tham khảo): ${nonSessionWithoutHttpOnly.map((c) => c.name).join(', ')}`,
      );
    }
  } else if (missingHttpOnlySession.length > 0) {
    const ratio = (sessionCookies.length - missingHttpOnlySession.length) / sessionCookies.length;
    httpOnlyPoints = roundPoints(5 * ratio);
    httpOnlyStatus = httpOnlyPoints === 0 ? 'fail' : 'warn';
    httpOnlyTitle = `${missingHttpOnlySession.length}/${sessionCookies.length} cookie phiên thiếu thuộc tính HttpOnly`;
    httpOnlyEvidence = truncateEvidence(
      `Thiếu HttpOnly: ${missingHttpOnlySession.map((c) => c.name).join(', ')}`,
    );
  }

  // 3. cookies.samesite (4)
  const validSameSite = (c: (typeof cookies)[number]) =>
    c.sameSite === 'Strict' || c.sameSite === 'Lax' || (c.sameSite === 'None' && c.secure);
  const badSameSite = cookies.filter((c) => !validSameSite(c));
  const sameSiteRatio = (total - badSameSite.length) / total;
  const sameSitePoints = roundPoints(4 * sameSiteRatio);
  const sameSiteStatus: Finding['status'] =
    badSameSite.length === 0 ? 'pass' : sameSitePoints === 0 ? 'fail' : 'warn';

  return [
    {
      id: 'cookies.secure',
      group: 'cookies',
      status: secureStatus,
      severity: secureStatus === 'pass' ? 'info' : 'high',
      points: securePoints,
      maxPoints: 6,
      title:
        insecure.length === 0
          ? `Tất cả ${total} cookie đều có thuộc tính Secure`
          : `${insecure.length}/${total} cookie thiếu thuộc tính Secure`,
      why: FINDING_COPY['cookies.secure']!.why,
      evidence:
        insecure.length > 0
          ? truncateEvidence(`Thiếu Secure: ${insecure.map((c) => c.name).join(', ')}`)
          : undefined,
      fix: insecure.length === 0 ? undefined : FINDING_COPY['cookies.secure']!.fix,
    },
    {
      id: 'cookies.httponly',
      group: 'cookies',
      status: httpOnlyStatus,
      severity: httpOnlyStatus === 'pass' || httpOnlyStatus === 'info' ? 'info' : 'high',
      points: httpOnlyPoints,
      maxPoints: 5,
      title: httpOnlyTitle,
      why: FINDING_COPY['cookies.httponly']!.why,
      evidence: httpOnlyEvidence,
      fix: missingHttpOnlySession.length === 0 ? undefined : FINDING_COPY['cookies.httponly']!.fix,
    },
    {
      id: 'cookies.samesite',
      group: 'cookies',
      status: sameSiteStatus,
      severity: sameSiteStatus === 'pass' ? 'info' : 'medium',
      points: sameSitePoints,
      maxPoints: 4,
      title:
        badSameSite.length === 0
          ? `Tất cả ${total} cookie đều có SameSite hợp lệ`
          : `${badSameSite.length}/${total} cookie thiếu hoặc cấu hình sai SameSite`,
      why: FINDING_COPY['cookies.samesite']!.why,
      evidence:
        badSameSite.length > 0
          ? truncateEvidence(
              `SameSite chưa đạt: ${badSameSite.map((c) => `${c.name} (${c.sameSite || 'trống'})`).join(', ')}`,
            )
          : undefined,
      fix: badSameSite.length === 0 ? undefined : FINDING_COPY['cookies.samesite']!.fix,
    },
  ];
}
