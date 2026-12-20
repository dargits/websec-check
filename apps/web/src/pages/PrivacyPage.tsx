import { useEffect, useState } from 'react';
import type { IpInfo } from '@websec/shared';
import { ApiRequestError, getIpInfo } from '../lib/api';
import { checkTimezoneConsistency, countryFlag, type TimezoneCheckResult } from '../lib/consistency';
import { collectWebRtcCandidates, evaluateWebRtc, type WebRtcEvaluation } from '../lib/webrtc';

interface PrivacyReport {
  ipInfo: IpInfo;
  webrtc: WebRtcEvaluation;
  timezone: TimezoneCheckResult;
  languages: string[];
}

export function PrivacyPage() {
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

  const issues: string[] = report
    ? [
        ...report.webrtc.issues,
        ...(report.timezone.status === 'warn'
          ? ['Múi giờ trình duyệt không khớp với quốc gia của địa chỉ IP.']
          : []),
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Kiểm tra quyền riêng tư trình duyệt
          </h1>
          <p className="mt-1.5 text-slate-700">
            Xem các website có thể biết gì về địa chỉ IP, rò rỉ WebRTC và múi giờ của bạn.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRerun}
          disabled={loading}
          className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {loading ? 'Đang kiểm tra…' : 'Kiểm tra lại'}
        </button>
      </div>

      <div
        role="note"
        className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-950"
      >
        <strong>Cam kết quyền riêng tư:</strong> Máy chủ <strong>không lưu trữ</strong> địa chỉ IP của bạn
        trong cơ sở dữ liệu hay tệp nhật ký (log). Toàn bộ kết quả kiểm tra WebRTC và múi giờ được tính toán
        trực tiếp trên trình duyệt của bạn và <strong>không bao giờ gửi về máy chủ</strong>.
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          {error}
        </div>
      )}

      {loading && !report && (
        <div role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
          Đang kiểm tra địa chỉ IP, kết nối WebRTC (STUN) và múi giờ…
        </div>
      )}

      {report && (
        <>
          {/* Verdict card */}
          <section
            data-testid="privacy-verdict"
            className={`rounded-2xl border p-6 shadow-sm ${
              issues.length === 0 ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
            }`}
          >
            <h2 className="text-xl font-bold text-slate-900">
              {issues.length === 0
                ? '✅ Không phát hiện rò rỉ'
                : `⚠️ Phát hiện ${issues.length} vấn đề cần chú ý`}
            </h2>
            {issues.length === 0 ? (
              <p className="mt-1.5 text-sm text-emerald-950">
                Không thấy dấu hiệu rò rỉ IP qua WebRTC hay lệch múi giờ rõ ràng trong lượt kiểm tra này.
              </p>
            ) : (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-950">
                {issues.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}

            <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">
              <div className="font-semibold text-slate-900">Cách khắc phục / tăng cường quyền riêng tư:</div>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Google Chrome / Edge / Brave:</strong> Cài tiện ích chính chủ{' '}
                  <em>WebRTC Network Limiter</em> và chọn chế độ chỉ dùng giao diện mặc định hoặc tắt UDP
                  không qua proxy.
                </li>
                <li>
                  <strong>Mozilla Firefox:</strong> Mở <code>about:config</code> và đặt{' '}
                  <code>media.peerconnection.enabled = false</code> (nếu bạn không dùng gọi video trên web).
                </li>
                <li>
                  <strong>Người dùng VPN:</strong> Bật tính năng <em>WebRTC Leak Protection</em> và{' '}
                  <em>Kill Switch</em> trong ứng dụng VPN.
                </li>
                <li>
                  <strong>Múi giờ hệ thống:</strong> Nếu cần ẩn vị trí thật khi dùng VPN, hãy đồng bộ múi giờ
                  hệ thống với quốc gia của máy chủ VPN.
                </li>
              </ul>
            </div>
          </section>

          {/* Cards grid */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* HTTP IP card */}
            <section
              data-testid="ip-card"
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h2 className="text-base font-bold text-slate-900">Địa chỉ IP công khai (HTTP)</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">IP của bạn</dt>
                  <dd data-testid="ip-value" className="font-mono font-semibold text-slate-900">
                    {report.ipInfo.ip}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Phiên bản</dt>
                  <dd className="text-slate-900">IPv{report.ipInfo.family}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Quốc gia</dt>
                  <dd className="text-slate-900">
                    {report.ipInfo.country
                      ? `${countryFlag(report.ipInfo.country.code)} ${report.ipInfo.country.name} (${report.ipInfo.country.code})`
                      : 'Không xác định'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Nhà mạng (ASN / ISP)</dt>
                  <dd className="text-right text-slate-900">
                    {report.ipInfo.asn
                      ? `AS${report.ipInfo.asn.number} · ${report.ipInfo.asn.org}`
                      : 'Không xác định'}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Consistency card */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">Tính nhất quán Múi giờ &amp; Ngôn ngữ</h2>
              <div className="mt-3 space-y-3 text-sm">
                <div>
                  <div className="font-medium text-slate-800">
                    {report.timezone.status === 'ok' ? '✅' : report.timezone.status === 'warn' ? '⚠️' : 'ℹ️'}{' '}
                    Múi giờ trình duyệt: <code>{report.timezone.browserTimezone}</code>
                  </div>
                  <p className="mt-1 text-slate-600">{report.timezone.message}</p>
                </div>
                <div className="border-t border-slate-100 pt-2.5">
                  <div className="font-medium text-slate-800">ℹ️ Ngôn ngữ trình duyệt (tham khảo)</div>
                  <p className="mt-1 font-mono text-xs text-slate-600">
                    navigator.languages:{' '}
                    {report.languages.length > 0 ? report.languages.join(', ') : 'Không rõ'}
                  </p>
                  {report.ipInfo.acceptLanguage && (
                    <p className="mt-0.5 font-mono text-xs text-slate-600">
                      Accept-Language: {report.ipInfo.acceptLanguage}
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* WebRTC card */}
          <section
            data-testid="webrtc-card"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900">Kiểm tra rò rỉ WebRTC (ICE / STUN)</h2>
            <div className="mt-3 space-y-2 text-sm">
              <p className="text-slate-800">
                <strong>IP nội bộ (host):</strong>{' '}
                {report.webrtc.hostStatus === 'ok' ? '✅' : report.webrtc.hostStatus === 'warn' ? '⚠️' : 'ℹ️'}{' '}
                {report.webrtc.hostMessage}
              </p>
              <p className="text-slate-800">
                <strong>IP công khai qua STUN (srflx):</strong>{' '}
                {report.webrtc.srflxStatus === 'ok'
                  ? '✅'
                  : report.webrtc.srflxStatus === 'warn'
                    ? '⚠️'
                    : 'ℹ️'}{' '}
                {report.webrtc.srflxMessage}
              </p>
            </div>

            {report.webrtc.candidates.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 pr-4">Loại</th>
                      <th className="py-1.5 pr-4">Địa chỉ</th>
                      <th className="py-1.5 pr-4">Giao thức</th>
                      <th className="py-1.5">Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.webrtc.candidates.map((c) => (
                      <tr key={`${c.type}-${c.address}-${c.protocol}`} className="border-b border-slate-100">
                        <td className="py-1.5 pr-4 font-mono">{c.type}</td>
                        <td className="py-1.5 pr-4 font-mono text-slate-900">{c.address}</td>
                        <td className="py-1.5 pr-4 uppercase">{c.protocol}</td>
                        <td className="py-1.5 text-slate-600">
                          {c.isMdns ? 'Ẩn danh mDNS' : c.family ? `IPv${c.family}` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <p className="text-xs text-slate-500">
        Dữ liệu định vị IP:{' '}
        <a
          href="https://db-ip.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-teal-800 underline"
        >
          IP Geolocation by DB-IP
        </a>{' '}
        (DB-IP Lite, giấy phép CC BY 4.0).
      </p>
    </div>
  );
}
