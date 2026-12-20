/**
 * Shared types between the API and the web app.
 * Keep this package free of runtime dependencies.
 */

export type FindingGroup = 'https' | 'headers' | 'cookies' | 'content' | 'disclosure';
export type FindingStatus = 'pass' | 'warn' | 'fail' | 'info';
export type FindingSeverity = 'high' | 'medium' | 'low' | 'info';
export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface FindingFix {
  nginx?: string;
  apache?: string;
  express?: string;
  note?: string;
}

export interface Finding {
  id: string;
  group: FindingGroup;
  status: FindingStatus;
  severity: FindingSeverity;
  points: number;
  maxPoints: number;
  /** Vietnamese title */
  title: string;
  /** Vietnamese explanation, 1–3 sentences */
  why: string;
  /** Observed value, truncated to 300 chars. Attacker-controlled: render as text only. */
  evidence?: string;
  fix?: FindingFix;
}

export interface GroupScore {
  group: FindingGroup;
  points: number;
  maxPoints: number;
}

export interface ScanResult {
  /** URL as submitted (normalized) */
  url: string;
  /** Final URL after redirects */
  finalUrl: string;
  statusCode: number | null;
  redirectChain: { url: string; status: number }[];
  score: number;
  grade: Grade;
  groups: GroupScore[];
  findings: Finding[];
  /** Number of network requests blocked by the egress safety policy */
  blockedRequests: number;
  /** ISO timestamp */
  scannedAt: string;
  durationMs: number;
}

export type ScanStatus = 'queued' | 'running' | 'done' | 'failed';

export interface ScanError {
  code: string;
  /** Vietnamese message */
  message: string;
}

export interface ScanJob {
  id: string;
  status: ScanStatus;
  /** 1-based position in queue while queued */
  position?: number;
  result?: ScanResult;
  error?: ScanError;
  /** Number of requests blocked by the safety policy (also for failed scans) */
  blockedRequests?: number;
}

export interface CreateScanResponse {
  id: string;
  status: ScanStatus;
  position?: number;
}

export interface IpInfo {
  ip: string;
  family: 4 | 6;
  country: { code: string; name: string } | null;
  asn: { number: number; org: string } | null;
  acceptLanguage: string;
}

export interface ApiErrorBody {
  error: ScanError;
}

export type BrowserHealth = 'ready' | 'error';

export interface HealthResponse {
  ok: true;
  queue: { size: number; pending: number };
  browser: BrowserHealth;
  sandbox: boolean;
}

export const GRADE_THRESHOLDS: readonly { grade: Grade; min: number }[] = [
  { grade: 'A', min: 90 },
  { grade: 'B', min: 80 },
  { grade: 'C', min: 65 },
  { grade: 'D', min: 50 },
  { grade: 'F', min: 0 },
];

export const GROUP_LABELS_VI: Record<FindingGroup, string> = {
  https: 'HTTPS',
  headers: 'Header bảo mật',
  cookies: 'Cookie',
  content: 'Nội dung',
  disclosure: 'Lộ thông tin',
};
