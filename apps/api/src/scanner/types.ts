export interface CookieEvidence {
  name: string;
  domain: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: 'Strict' | 'Lax' | 'None' | '';
}

export interface SubresourceEvidence {
  url: string;
  resourceType: string;
  scheme: string;
  host: string;
  failed: boolean;
  blocked: boolean;
}

export interface ScriptEvidence {
  src: string;
  host: string;
  hasIntegrity: boolean;
  isThirdParty: boolean;
}

export interface HttpRedirectEvidence {
  checked: boolean;
  redirectedToHttps: boolean;
  status?: number;
  location?: string;
}

export interface ScanEvidence {
  requestedUrl: string;
  finalUrl: string;
  statusCode: number | null;
  redirectChain: { url: string; status: number }[];
  /** Lowercased header names from the main document response. */
  headers: Record<string, string>;
  tls: {
    isHttps: boolean;
    certError?: string;
  };
  httpRedirect: HttpRedirectEvidence;
  /** Cookie metadata only — values are never stored. */
  cookies: CookieEvidence[];
  subresources: SubresourceEvidence[];
  scripts: ScriptEvidence[];
  consoleErrors: {
    count: number;
    samples: string[];
  };
  blockedRequests: number;
  durationMs: number;
}

export const MAX_EVIDENCE_LENGTH = 300;

export function truncateEvidence(value: string, max = MAX_EVIDENCE_LENGTH): string {
  const cleaned = value.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 1)}…`;
}
