import type { Finding } from '@websec/shared';
import { FINDING_COPY } from '../fixes.js';
import { truncateEvidence, type ScanEvidence } from '../types.js';

/** Content group checks (15 points total) + info findings (0 points). */
export function checkContent(evidence: ScanEvidence): Finding[] {
  const findings: Finding[] = [];

  // 1. mixed.content (10)
  const mixed = evidence.tls.isHttps ? evidence.subresources.filter((r) => r.scheme === 'http:') : [];

  if (!evidence.tls.isHttps) {
    findings.push({
      id: 'mixed.content',
      group: 'content',
      status: 'info',
      severity: 'info',
      points: 10,
      maxPoints: 10,
      title: 'Không áp dụng kiểm tra nội dung hỗn hợp (trang chưa dùng HTTPS)',
      why: FINDING_COPY['mixed.content']!.why,
    });
  } else if (mixed.length > 0) {
    const sample = mixed
      .slice(0, 5)
      .map((r) => `${r.resourceType}: ${r.url}`)
      .join(', ');
    findings.push({
      id: 'mixed.content',
      group: 'content',
      status: 'fail',
      severity: 'high',
      points: 0,
      maxPoints: 10,
      title: `Phát hiện ${mixed.length} tài nguyên HTTP trên trang HTTPS (mixed content)`,
      why: FINDING_COPY['mixed.content']!.why,
      evidence: truncateEvidence(sample),
      fix: FINDING_COPY['mixed.content']!.fix,
    });
  } else {
    findings.push({
      id: 'mixed.content',
      group: 'content',
      status: 'pass',
      severity: 'info',
      points: 10,
      maxPoints: 10,
      title: 'Không phát hiện nội dung hỗn hợp (mixed content)',
      why: FINDING_COPY['mixed.content']!.why,
    });
  }

  // 2. third.party (5)
  const thirdPartyScripts = evidence.scripts.filter((s) => s.isThirdParty);
  const thirdPartyHosts = [...new Set(thirdPartyScripts.map((s) => s.host).filter(Boolean))];
  const hostCount = thirdPartyHosts.length;

  let tpPoints = 5;
  let tpStatus: Finding['status'] = 'pass';
  let tpSeverity: Finding['severity'] = 'info';
  let tpTitle =
    hostCount === 0
      ? 'Không tải script từ bên thứ ba'
      : `Tải script từ ${hostCount} tên miền bên thứ ba (trong ngưỡng an toàn ≤ 3)`;

  if (hostCount > 8) {
    tpPoints = 0;
    tpStatus = 'fail';
    tpSeverity = 'medium';
    tpTitle = `Tải script từ quá nhiều tên miền bên thứ ba (${hostCount} tên miền, > 8)`;
  } else if (hostCount >= 4) {
    tpPoints = 3;
    tpStatus = 'warn';
    tpSeverity = 'low';
    tpTitle = `Tải script từ ${hostCount} tên miền bên thứ ba (4–8 tên miền)`;
  }

  findings.push({
    id: 'third.party',
    group: 'content',
    status: tpStatus,
    severity: tpSeverity,
    points: tpPoints,
    maxPoints: 5,
    title: tpTitle,
    why: FINDING_COPY['third.party']!.why,
    evidence: hostCount > 0 ? truncateEvidence(thirdPartyHosts.join(', ')) : undefined,
    fix: tpStatus === 'pass' ? undefined : FINDING_COPY['third.party']!.fix,
  });

  // 3. third.party.sri (info, 0 points)
  const missingSri = thirdPartyScripts.filter((s) => !s.hasIntegrity);
  if (missingSri.length > 0) {
    findings.push({
      id: 'third.party.sri',
      group: 'content',
      status: 'info',
      severity: 'info',
      points: 0,
      maxPoints: 0,
      title: `${missingSri.length} script bên thứ ba chưa có thuộc tính integrity (SRI)`,
      why: FINDING_COPY['third.party.sri']!.why,
      evidence: truncateEvidence(
        missingSri
          .slice(0, 5)
          .map((s) => s.src)
          .join(', '),
      ),
      fix: FINDING_COPY['third.party.sri']!.fix,
    });
  }

  // 4. console.errors (info, 0 points)
  if (evidence.consoleErrors.count > 0) {
    findings.push({
      id: 'console.errors',
      group: 'content',
      status: 'info',
      severity: 'info',
      points: 0,
      maxPoints: 0,
      title: `Có ${evidence.consoleErrors.count} lỗi trong console trình duyệt`,
      why: FINDING_COPY['console.errors']!.why,
      evidence: truncateEvidence(evidence.consoleErrors.samples.join(' | ')),
    });
  }

  return findings;
}
