import type { ApiErrorBody, CreateScanResponse, IpInfo, ScanJob } from '@websec/shared';

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly retryAfterSec?: number,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const errBody = data as ApiErrorBody | null;
    const code = errBody?.error?.code ?? 'REQUEST_FAILED';
    const message = errBody?.error?.message ?? 'Không thể kết nối máy chủ. Vui lòng thử lại sau.';
    const rawRetry = res.headers.get('retry-after');
    const parsedRetry = rawRetry ? Number(rawRetry) : NaN;
    const retryAfterSec =
      Number.isFinite(parsedRetry) && parsedRetry > 0 ? Math.ceil(parsedRetry) : undefined;
    throw new ApiRequestError(res.status, code, message, retryAfterSec);
  }
  return data as T;
}

export async function createScan(url: string): Promise<CreateScanResponse> {
  const res = await fetch('/api/scans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  return parseJson<CreateScanResponse>(res);
}

export async function getScan(id: string): Promise<ScanJob> {
  const res = await fetch(`/api/scans/${encodeURIComponent(id)}`, {
    cache: 'no-store',
  });
  return parseJson<ScanJob>(res);
}

export async function getIpInfo(): Promise<IpInfo> {
  const res = await fetch('/api/ip', { cache: 'no-store' });
  return parseJson<IpInfo>(res);
}

/**
 * Validate a scanned URL before rendering as a clickable `href` (§8).
 * Only `http:` and `https:` URLs are ever allowed as links.
 */
export function safeHttpHref(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
    return null;
  } catch {
    return null;
  }
}

export type UrlHintKey =
  'url.empty' | 'url.tooLong' | 'url.schemeOnly' | 'url.noSpaces' | 'url.missingHost' | 'url.invalidFormat';

/** Client-side UX hint only; the server enforces the real SSRF policy. */
export function validateUrlHintKey(raw: string): UrlHintKey | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'url.empty';
  if (trimmed.length > 2048) return 'url.tooLong';
  if (/^(javascript|data|file|ftp|gopher):/i.test(trimmed)) {
    return 'url.schemeOnly';
  }
  if (/\s/.test(trimmed)) return 'url.noSpaces';
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return 'url.schemeOnly';
    }
    if (!u.hostname) return 'url.missingHost';
    return null;
  } catch {
    return 'url.invalidFormat';
  }
}
