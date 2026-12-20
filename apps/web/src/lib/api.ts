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

/** Client-side UX hint only; the server enforces the real SSRF policy. */
export function validateUrlHint(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Vui lòng nhập địa chỉ website cần kiểm tra.';
  if (trimmed.length > 2048) return 'Địa chỉ URL quá dài (tối đa 2048 ký tự).';
  if (/^(javascript|data|file|ftp|gopher):/i.test(trimmed)) {
    return 'Chỉ hỗ trợ địa chỉ http:// hoặc https://.';
  }
  if (/\s/.test(trimmed)) return 'Địa chỉ URL không được chứa khoảng trắng.';
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return 'Chỉ hỗ trợ địa chỉ http:// hoặc https://.';
    }
    if (!u.hostname) return 'Thiếu tên miền trong URL.';
    return null;
  } catch {
    return 'Địa chỉ URL chưa đúng định dạng (ví dụ: example.com hoặc https://example.com).';
  }
}
