import { useEffect, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Globe,
  Info,
  Laptop,
  Lock,
  Radio,
  RefreshCw,
} from 'lucide-react';
import type { IpInfo } from '@websec/shared';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { ApiRequestError, getIpInfo } from '../lib/api';
import { checkTimezoneConsistency, countryFlag, type TimezoneCheckResult } from '../lib/consistency';
import { collectWebRtcCandidates, evaluateWebRtc, type WebRtcEvaluation } from '../lib/webrtc';

interface PrivacyReport {
  ipInfo: IpInfo;
  webrtc: WebRtcEvaluation;
  timezone: TimezoneCheckResult;
  languages: string[];
}

function StatusGlyph({ status }: { status: 'ok' | 'warn' | 'info' | 'none' }) {
  if (status === 'ok') {
    return <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-label="An toàn" />;
  }
  if (status === 'warn') {
    return <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" aria-label="Cảnh báo" />;
  }
  return <Info className="h-5 w-5 shrink-0 text-sky-400" aria-label="Thông tin" />;
}

function FixAccordion({ title = 'Cách khắc phục', children }: { title?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4 border-t border-[var(--border)] pt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[40px] w-full cursor-pointer items-center justify-between text-xs font-semibold text-cyan-400 hover:underline [data-theme=light]_&:text-cyan-800"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && <div className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{children}</div>}
    </div>
  );
}

export function PrivacyPage() {
  const { showToast } = useToast();
  const [runId, setRunId] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<PrivacyReport | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function execute() {
      try {
        const [ipInfo, rtcRaw] = await Promise.all([getIpInfo(), collectWebRtcCandidates(5_000)]);
        if (cancelled) return;
        const webrtc = evaluateWebRtc(rtcRaw.candidates, ipInfo.ip, ipInfo.family, rtcRaw.available);
        const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Không xác định';
        const timezone = checkTimezoneConsistency(
          browserTz,
          ipInfo.country?.code ?? null,
          ipInfo.country?.name ?? null,
        );
        const languages =
          navigator.languages && navigator.languages.length > 0
            ? [...navigator.languages]
            : navigator.language
              ? [navigator.language]
              : [];

        setReport({ ipInfo, webrtc, timezone, languages });
      } catch (err: unknown) {
        if (cancelled) return;
        if (err instanceof ApiRequestError) {
          setError(err.message);
        } else {
          setError('Không thể hoàn tất kiểm tra quyền riêng tư. Vui lòng thử lại.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void execute();
    return () => {
      cancelled = true;
    };
  }, [runId]);

  const handleRerun = () => {
    setLoading(true);
    setError(null);
    setRunId((n) => n + 1);
  };

  const handleCopyIp = async (ip: string) => {
    try {
      await navigator.clipboard.writeText(ip);
      showToast('Đã sao chép địa chỉ IP');
    } catch {
      // ignore
    }
  };

  const issues: string[] = report
    ? [
        ...report.webrtc.issues,
        ...(report.timezone.status === 'warn'
          ? ['Múi giờ trình duyệt không khớp với quốc gia của địa chỉ IP.']
          : []),
      ]
    : [];

  return (
    <div>
      {/* Hero header */}
      <section className="hero-backdrop border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <Badge tone="accent" className="mb-3">
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Chạy trực tiếp trên trình duyệt của bạn</span>
              </Badge>
              <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
                Kiểm tra quyền riêng tư trình duyệt
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
                Xem website đang thấy gì về địa chỉ IP, nhà mạng, rò rỉ WebRTC (VPN/proxy) và múi giờ của bạn.
              </p>
            </div>
            <Button onClick={handleRerun} loading={loading} className="w-full sm:w-auto">
              {!loading && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
              <span>{loading ? 'Đang kiểm tra…' : 'Kiểm tra lại'}</span>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-8 sm:px-6 lg:py-12">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-400 [data-theme=light]_&:text-rose-800"
          >
            {error}
          </div>
        )}

        {loading && !report && (
          <div role="status" aria-live="polite" className="space-y-6">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <div className="grid gap-5 md:grid-cols-2">
              <Skeleton className="h-56 w-full rounded-2xl" />
              <Skeleton className="h-56 w-full rounded-2xl" />
              <Skeleton className="h-48 w-full rounded-2xl" />
              <Skeleton className="h-48 w-full rounded-2xl" />
            </div>
          </div>
        )}

        {report && (
          <>
            {/* Verdict banner */}
            <Card
              data-testid="privacy-verdict"
              className={`p-6 sm:p-7 ${
                issues.length === 0
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : 'border-amber-500/35 bg-amber-500/10'
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  {issues.length === 0 ? (
                    <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-7 w-7 shrink-0 text-amber-400" aria-hidden="true" />
                  )}
                  <div>
                    <h2 className="text-xl font-bold text-[var(--text)]">
                      {issues.length === 0
                        ? 'Không phát hiện rò rỉ'
                        : `Phát hiện ${issues.length} vấn đề cần chú ý`}
                    </h2>
                    {issues.length === 0 ? (
                      <p className="mt-1 text-sm text-[var(--text-muted)]">
                        Không thấy dấu hiệu rò rỉ IP qua WebRTC hay lệch múi giờ trong lượt kiểm tra này.
                      </p>
                    ) : (
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text)]">
                        {issues.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            {/* 2-column detail cards */}
            <div className="grid gap-5 md:grid-cols-2">
              {/* 1. Public IP card */}
              <Card data-testid="ip-card" className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Globe className="h-5 w-5 text-cyan-400" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[var(--text)]">IP công khai (HTTP)</h2>
                  </div>
                  <Badge tone="accent">IPv{report.ipInfo.family}</Badge>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3">
                  <span
                    data-testid="ip-value"
                    className="break-all font-mono text-base font-semibold text-[var(--text)]"
                  >
                    {report.ipInfo.ip}
                  </span>
                  <button
                    type="button"
                    aria-label="Sao chép địa chỉ IP"
                    onClick={() => void handleCopyIp(report.ipInfo.ip)}
                    className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text)] hover:border-cyan-400/50"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sao chép</span>
                  </button>
                </div>

                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Quốc gia</dt>
                    <dd className="text-right font-medium text-[var(--text)]">
                      {report.ipInfo.country
                        ? `${countryFlag(report.ipInfo.country.code)} ${report.ipInfo.country.name} (${report.ipInfo.country.code})`
                        : 'Không xác định'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Nhà mạng (ASN / ISP)</dt>
                    <dd className="text-right font-medium text-[var(--text)]">
                      {report.ipInfo.asn
                        ? `AS${report.ipInfo.asn.number} · ${report.ipInfo.asn.org}`
                        : 'Không xác định'}
                    </dd>
                  </div>
                </dl>

                <FixAccordion title="Tìm hiểu thêm">
                  Đây là địa chỉ IP mà mọi website bạn truy cập nhìn thấy qua giao thức HTTP. Nếu bạn đang
                  dùng VPN, địa chỉ này phải thuộc máy chủ VPN chứ không phải nhà mạng thật của bạn.
                </FixAccordion>
              </Card>

              {/* 2. WebRTC public leak (srflx) card */}
              <Card data-testid="webrtc-card" className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Radio className="h-5 w-5 text-cyan-400" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[var(--text)]">WebRTC (ICE / STUN)</h2>
                  </div>
                  <StatusGlyph status={report.webrtc.srflxStatus} />
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">
                  {report.webrtc.srflxMessage}
                </p>

                {report.webrtc.candidates.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Các ICE candidate ghi nhận
                    </div>
                    <ul className="space-y-1.5">
                      {report.webrtc.candidates.map((c) => (
                        <li
                          key={`${c.type}-${c.address}-${c.protocol}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Badge tone={c.type === 'srflx' ? 'accent' : 'neutral'}>{c.type}</Badge>
                            <span className="break-all font-mono text-[var(--text)]">{c.address}</span>
                          </div>
                          <span className="font-mono uppercase text-[var(--text-muted)]">
                            {c.protocol}
                            {c.isMdns ? ' · mDNS' : c.family ? ` · IPv${c.family}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <FixAccordion>
                  <ul className="list-disc space-y-1.5 pl-4">
                    <li>
                      <strong className="text-[var(--text)]">Chrome / Edge / Brave:</strong> Cài tiện ích{' '}
                      <em>WebRTC Network Limiter</em> và chọn tắt UDP không qua proxy.
                    </li>
                    <li>
                      <strong className="text-[var(--text)]">Firefox:</strong> Mở <code>about:config</code> và
                      đặt <code>media.peerconnection.enabled = false</code>.
                    </li>
                    <li>
                      <strong className="text-[var(--text)]">VPN:</strong> Bật tính năng{' '}
                      <em>WebRTC Leak Protection</em> và <em>Kill Switch</em>.
                    </li>
                  </ul>
                </FixAccordion>
              </Card>

              {/* 3. Local IP / mDNS card */}
              <Card className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Laptop className="h-5 w-5 text-cyan-400" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[var(--text)]">IP mạng nội bộ (mDNS)</h2>
                  </div>
                  <StatusGlyph status={report.webrtc.hostStatus} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">{report.webrtc.hostMessage}</p>
                <FixAccordion>
                  Các trình duyệt hiện đại thay thế IP LAN nội bộ (như <code>192.168.x.x</code>) bằng tên ngẫu
                  nhiên <code>.local</code> (mDNS) để tránh lộ cấu trúc mạng nội bộ. Nếu vẫn thấy IP nội bộ,
                  hãy cập nhật trình duyệt hoặc giới hạn WebRTC.
                </FixAccordion>
              </Card>

              {/* 4. Timezone & Language consistency card */}
              <Card className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-5 w-5 text-cyan-400" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[var(--text)]">Múi giờ &amp; Ngôn ngữ</h2>
                  </div>
                  <StatusGlyph status={report.timezone.status} />
                </div>

                <div className="mt-3 space-y-2 text-sm">
                  <p className="text-[var(--text)]">
                    Múi giờ trình duyệt:{' '}
                    <code className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-xs">
                      {report.timezone.browserTimezone}
                    </code>
                  </p>
                  <p className="text-[var(--text-muted)]">{report.timezone.message}</p>
                </div>

                <div className="mt-4 space-y-1 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)]">
                  <div>
                    Ngôn ngữ trình duyệt (tham khảo):{' '}
                    <code className="text-[var(--text)]">
                      {report.languages.length > 0 ? report.languages.join(', ') : 'Không rõ'}
                    </code>
                  </div>
                  {report.ipInfo.acceptLanguage && (
                    <div className="break-all">
                      Accept-Language:{' '}
                      <code className="text-[var(--text)]">{report.ipInfo.acceptLanguage}</code>
                    </div>
                  )}
                </div>

                <FixAccordion>
                  Nếu bạn dùng VPN sang quốc gia khác nhưng múi giờ hệ điều hành vẫn giữ nguyên, website có
                  thể nhận ra sự chênh lệch này. Hãy đồng bộ múi giờ hệ thống hoặc dùng trình duyệt hỗ trợ giả
                  lập múi giờ khi cần ẩn danh cao.
                </FixAccordion>
              </Card>
            </div>
          </>
        )}

        {/* Privacy statement + DB-IP attribution */}
        <Card className="p-5">
          <div className="flex items-start gap-3 text-sm text-[var(--text-muted)]">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
            <div>
              <p className="text-[var(--text)]">
                <strong>Cam kết quyền riêng tư:</strong> Máy chủ <strong>không lưu trữ</strong> địa chỉ IP của
                bạn trong cơ sở dữ liệu hay tệp nhật ký (log). Toàn bộ kết quả kiểm tra WebRTC và múi giờ được
                tính toán trực tiếp trên trình duyệt và <strong>không bao giờ gửi về máy chủ</strong>.
              </p>
              <p className="mt-2 text-xs">
                Dữ liệu định vị IP:{' '}
                <a
                  href="https://db-ip.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400 underline [data-theme=light]_&:text-cyan-800"
                >
                  IP Geolocation by DB-IP
                </a>{' '}
                (DB-IP Lite, giấy phép CC BY 4.0).
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
