import {
  GRADE_THRESHOLDS,
  type Finding,
  type FindingGroup,
  type Grade,
  type GroupScore,
  type ScanResult,
} from '@websec/shared';
import { checkContent } from './checks/content.js';
import { checkCookies } from './checks/cookies.js';
import { checkDisclosure } from './checks/disclosure.js';
import { checkHeaders } from './checks/headers.js';
import { checkHttps } from './checks/https.js';
import type { ScanEvidence } from './types.js';

const GROUP_ORDER: readonly FindingGroup[] = ['https', 'headers', 'cookies', 'content', 'disclosure'];

export function gradeForScore(score: number): Grade {
  for (const { grade, min } of GRADE_THRESHOLDS) {
    if (score >= min) return grade;
  }
  return 'F';
}

export function evaluateFindings(findings: Finding[]): {
  score: number;
  grade: Grade;
  groups: GroupScore[];
} {
  const byGroup = new Map<FindingGroup, { points: number; maxPoints: number }>();
  for (const g of GROUP_ORDER) byGroup.set(g, { points: 0, maxPoints: 0 });

  for (const f of findings) {
    const entry = byGroup.get(f.group);
    if (!entry) continue;
    entry.points += f.points;
    entry.maxPoints += f.maxPoints;
  }

  const groups: GroupScore[] = GROUP_ORDER.map((group) => {
    const entry = byGroup.get(group)!;
    return {
      group,
      points: Math.round(entry.points * 10) / 10,
      maxPoints: entry.maxPoints,
    };
  });

  const rawTotal = groups.reduce((acc, g) => acc + g.points, 0);
  const score = Math.max(0, Math.min(100, Math.round(rawTotal)));
  return { score, grade: gradeForScore(score), groups };
}

export function scoreEvidence(evidence: ScanEvidence, scannedAt = new Date().toISOString()): ScanResult {
  const findings: Finding[] = [
    ...checkHttps(evidence),
    ...checkHeaders(evidence),
    ...checkCookies(evidence),
    ...checkContent(evidence),
    ...checkDisclosure(evidence),
  ];

  const { score, grade, groups } = evaluateFindings(findings);

  return {
    url: evidence.requestedUrl,
    finalUrl: evidence.finalUrl,
    statusCode: evidence.statusCode,
    redirectChain: evidence.redirectChain,
    score,
    grade,
    groups,
    findings,
    blockedRequests: evidence.blockedRequests,
    scannedAt,
    durationMs: evidence.durationMs,
  };
}
