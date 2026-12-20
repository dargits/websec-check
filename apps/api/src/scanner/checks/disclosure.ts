import type { Finding } from '@websec/shared';
import { FINDING_COPY } from '../fixes.js';
import { truncateEvidence, type ScanEvidence } from '../types.js';

const VERSION_RE = /(?:\/\s*\d+|\b\d+\.\d+)/;

const POWERED_HEADERS = ['x-powered-by', 'x-aspnet-version', 'x-aspnetmvc-version', 'x-generator'] as const;

/** Information disclosure checks (10 points total). */
export function checkDisclosure(evidence: ScanEvidence): Finding[] {
  const h = evidence.headers;
  const server = h['server']?.trim();
  const hasServerVersion = server !== undefined && VERSION_RE.test(server);

  const exposedPowered: string[] = [];
  for (const name of POWERED_HEADERS) {
    const val = h[name]?.trim();
    if (val) exposedPowered.push(`${name}: ${val}`);
  }
  const hasPowered = exposedPowered.length > 0;

  return [
    {
      id: 'server.version',
      group: 'disclosure',
      status: hasServerVersion ? 'warn' : 'pass',
      severity: hasServerVersion ? 'low' : 'info',
      points: hasServerVersion ? 0 : 5,
      maxPoints: 5,
      title: hasServerVersion
        ? 'Header Server để lộ số phiên bản phần mềm'
        : 'Header Server không để lộ số phiên bản',
      why: FINDING_COPY['server.version']!.why,
      evidence: server ? truncateEvidence(server) : undefined,
      fix: hasServerVersion ? FINDING_COPY['server.version']!.fix : undefined,
    },
    {
      id: 'powered.by',
      group: 'disclosure',
      status: hasPowered ? 'warn' : 'pass',
      severity: hasPowered ? 'low' : 'info',
      points: hasPowered ? 0 : 5,
      maxPoints: 5,
      title: hasPowered
        ? 'Header phản hồi tiết lộ công nghệ phía máy chủ (X-Powered-By / X-Generator)'
        : 'Không để lộ header X-Powered-By hoặc tương tự',
      why: FINDING_COPY['powered.by']!.why,
      evidence: hasPowered ? truncateEvidence(exposedPowered.join(' | ')) : undefined,
      fix: hasPowered ? FINDING_COPY['powered.by']!.fix : undefined,
    },
  ];
}
