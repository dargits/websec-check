import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { GROUP_LABELS_VI, type ScanJob } from '@websec/shared';
import { FindingAccordion } from '../components/FindingAccordion';
import { GradeBadge } from '../components/GradeBadge';
import { ScanProgress } from '../components/ScanProgress';
import { ApiRequestError, getScan, safeHttpHref } from '../lib/api';

const POLL_INTERVAL_MS = 1500;
const MAX_POLL_MS = 60_000;

export function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const [job, setJob] = useState<ScanJob | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    const startedAt = Date.now();
    let pollTimer: number | undefined;

    const tickTimer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);

    const poll = async () => {
      try {
        const data = await getScan(id);
        if (cancelled) return;
        setJob(data);
        setLoadError(null);
        if (data.status === 'done' || data.status === 'failed') {
          window.clearInterval(tickTimer);
          return;
        }
        if (Date.now() - startedAt >= MAX_POLL_MS) {
          window.clearInterval(tickTimer);
          setLoadError('Quá thời gian chờ kết quả (60 giây). Vui lòng tải lại trang hoặc quét lại.');
          return;
        }
        pollTimer = window.setTimeout(() => void poll(), POLL_INTERVAL_MS);
      } catch (err: unknown) {
        if (cancelled) return;
        window.clearInterval(tickTimer);
        if (err instanceof ApiRequestError) {
          setLoadError(err.message);
        } else {
          setLoadError('Không thể tải kết quả quét. Vui lòng thử lại sau.');
        }
      }
    };

    void poll();

    return () => {
      cancelled = true;
      window.clearInterval(tickTimer);
      if (pollTimer !== undefined) window.clearTimeout(pollTimer);
    };
  }, [id]);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadJson = () => {
    if (!job?.result) return;
    const blob = new Blob([JSON.stringify(job.result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `websec-check-${job.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const effectiveError = !id ? 'Thiếu mã kết quả quét.' : loadError;

  if (effectiveError) {
    return (
      <section className="rounded-xl border border-rose-200 bg-rose-50 p-6">
        <h1 className="text-xl font-bold text-rose-900">Không thể hiển thị kết quả</h1>
        <p className="mt-2 text-sm text-rose-800">{effectiveError}</p>
        <Link
          to="/"
          className="mt-4 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Quét website khác
        </Link>
      </section>
    );
  }

  if (!job || job.status === 'queued' || job.status === 'running') {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Đang kiểm tra bảo mật</h1>
        <ScanProgress status={job?.status ?? 'queued'} position={job?.position} elapsedSec={elapsedSec} />
      </section>
    );
  }

  if (job.status === 'failed' || !job.result) {
    return (
      <section data-testid="scan-failed" className="rounded-xl border border-rose-200 bg-rose-50 p-6">
        <h1 className="text-xl font-bold text-rose-900">Không thể hoàn tất lượt quét</h1>
        <p className="mt-2 text-sm text-rose-800">
          {job.error?.message ?? 'Đã xảy ra lỗi khi tải trang web.'}
        </p>
        {job.blockedRequests !== undefined && job.blockedRequests > 0 && (
          <p className="mt-2 text-sm font-medium text-amber-900">
            Chính sách an toàn đã chặn {job.blockedRequests} yêu cầu tới địa chỉ không được phép.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Quét website khác
          </Link>
        </div>
      </section>
    );
  }

  const { result } = job;
  const safeFinalHref = safeHttpHref(result.finalUrl);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <GradeBadge grade={result.grade} score={result.score} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopyShare()}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              {copiedLink ? 'Đã sao chép liên kết ✓' : 'Sao chép liên kết'}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Tải JSON
            </button>
            <Link
              to="/"
              className="rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Quét trang khác
            </Link>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">URL cuối cùng</dt>
            <dd className="mt-0.5 break-all font-mono text-slate-900">
              {safeFinalHref ? (
                <a
                  href={safeFinalHref}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="text-teal-800 underline"
                >
                  {result.finalUrl}
                </a>
              ) : (
                result.finalUrl
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">Thông tin lượt quét</dt>
            <dd className="mt-0.5 text-slate-700">
              HTTP {result.statusCode ?? '—'} · Thời gian {(result.durationMs / 1000).toFixed(1)} giây ·{' '}
              {new Date(result.scannedAt).toLocaleString('vi-VN')}
            </dd>
          </div>
        </dl>

        {result.redirectChain.length > 0 && (
          <div className="mt-3 text-xs text-slate-600">
            <span className="font-semibold">Chuỗi chuyển hướng: </span>
            {result.redirectChain.map((h, i) => (
              <span key={`${h.url}-${i}`} className="font-mono">
                {h.url} ({h.status}) →{' '}
              </span>
            ))}
            <span className="font-mono">{result.finalUrl}</span>
          </div>
        )}

        {result.blockedRequests > 0 && (
          <div
            role="note"
            className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900"
          >
            Chính sách an toàn đã chặn <strong>{result.blockedRequests}</strong> yêu cầu mạng tới địa chỉ nội
            bộ hoặc không được phép trong quá trình tải trang.
          </div>
        )}
      </section>

      <section aria-label="Điểm theo từng nhóm" className="grid gap-3 sm:grid-cols-5">
        {result.groups.map((g) => (
          <div key={g.group} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold text-slate-600">{GROUP_LABELS_VI[g.group]}</div>
            <div className="mt-1 text-xl font-bold text-slate-900">
              {g.points}
              <span className="text-xs font-normal text-slate-500">/{g.maxPoints}</span>
            </div>
            <progress
              aria-label={`Điểm nhóm ${GROUP_LABELS_VI[g.group]}`}
              value={g.points}
              max={g.maxPoints}
              className="mt-2 h-2 w-full accent-teal-700"
            />
          </div>
        ))}
      </section>

      <section>
        <FindingAccordion findings={result.findings} />
      </section>
    </div>
  );
}
