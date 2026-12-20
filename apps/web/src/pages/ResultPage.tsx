import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AlertTriangle, Download, ExternalLink, Link2, RefreshCw, ShieldAlert } from 'lucide-react';
import type { ScanJob } from '@websec/shared';
import { FindingAccordion } from '../components/FindingAccordion';
import { ScanProgress } from '../components/ScanProgress';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { GradeRing } from '../components/ui/GradeRing';
import { ScoreBar } from '../components/ui/ScoreBar';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { useI18n } from '../i18n/context';
import { ApiRequestError, createScan, getScan, safeHttpHref } from '../lib/api';

const POLL_INTERVAL_MS = 1500;
const MAX_POLL_MS = 60_000;

export function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { t, localePath, formatDate, formatNumber, localizeError } = useI18n();
  const [job, setJob] = useState<ScanJob | null>(null);
  const [loadError, setLoadError] = useState<{ code?: string; message?: string } | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [rescanning, setRescanning] = useState(false);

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
          setLoadError({ code: 'POLL_TIMEOUT' });
          return;
        }
        pollTimer = window.setTimeout(() => void poll(), POLL_INTERVAL_MS);
      } catch (err: unknown) {
        if (cancelled) return;
        window.clearInterval(tickTimer);
        if (err instanceof ApiRequestError) {
          setLoadError({ code: err.code, message: err.message });
        } else {
          setLoadError({ code: 'REQUEST_FAILED' });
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
      showToast(t('common.copiedLinkToast'));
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
    showToast(t('common.downloadedJsonToast'));
  };

  const handleRescan = async () => {
    if (!job?.result) return;
    setRescanning(true);
    try {
      const created = await createScan(job.result.url);
      if (created.id === job.id) {
        showToast(t('common.cachedRescanToast'));
      } else {
        navigate(localePath(`/r/${created.id}`));
      }
    } catch (err: unknown) {
      showToast(
        err instanceof ApiRequestError ? localizeError(err.code, err.message) : t('common.rescanFailedToast'),
      );
    } finally {
      setRescanning(false);
    }
  };

  const effectiveError = !id
    ? t('result.missingId')
    : loadError
      ? loadError.code === 'POLL_TIMEOUT'
        ? t('result.pollTimeout')
        : localizeError(loadError.code, loadError.message)
      : null;

  if (effectiveError) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
        <EmptyState
          icon={<AlertTriangle className="h-6 w-6 text-rose-400" aria-hidden="true" />}
          title={t('result.cannotDisplay')}
          description={effectiveError}
          action={
            <Link
              to={localePath('/')}
              className="accent-gradient inline-flex min-h-[44px] items-center rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-950"
            >
              {t('common.scanAnother')}
            </Link>
          }
        />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <Card className="space-y-4 p-6">
            <Skeleton className="mx-auto h-32 w-32 rounded-full" />
            <Skeleton className="mx-auto h-5 w-3/4" />
            <Skeleton className="h-24 w-full" />
          </Card>
          <div className="space-y-3">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (job.status === 'queued' || job.status === 'running') {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <h1 className="sr-only">{t('progress.srTitle')}</h1>
        <ScanProgress status={job.status} position={job.position} elapsedSec={elapsedSec} />
      </div>
    );
  }

  if (job.status === 'failed' || !job.result) {
    const baseMsg = localizeError(job.error?.code, job.error?.message);
    const blockedNote =
      job.blockedRequests && job.blockedRequests > 0
        ? t('result.blockedSuffix', { count: job.blockedRequests })
        : '';

    return (
      <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
        <EmptyState
          testId="scan-failed"
          icon={<ShieldAlert className="h-6 w-6 text-rose-400" aria-hidden="true" />}
          title={t('result.failedTitle')}
          description={`${baseMsg}${blockedNote}`}
          action={
            <Link
              to={localePath('/')}
              className="accent-gradient inline-flex min-h-[44px] items-center rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-950"
            >
              {t('common.scanAnother')}
            </Link>
          }
        />
      </div>
    );
  }

  const { result } = job;
  const safeFinalHref = safeHttpHref(result.finalUrl);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        {/* Left sticky summary column */}
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-24">
          <Card gradient className="animate-fade-up p-6">
            <h1 className="sr-only">{t('result.srHeading', { url: result.finalUrl })}</h1>

            <div className="flex justify-center">
              <GradeRing grade={result.grade} score={result.score} />
            </div>

            <div className="mt-5 border-t border-[var(--border)] pt-4 text-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('result.finalUrl')}
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-xs text-[var(--text)]">
                {safeFinalHref ? (
                  <a
                    href={safeFinalHref}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    title={result.finalUrl}
                    className="inline-flex min-w-0 items-center gap-1 truncate text-[var(--badge-accent-text)] hover:underline"
                  >
                    <span className="truncate">{result.finalUrl}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <span title={result.finalUrl} className="truncate">
                    {result.finalUrl}
                  </span>
                )}
              </div>
              <div className="mt-2 text-xs text-[var(--text-muted)]">
                HTTP {result.statusCode ?? '—'} · {formatNumber(result.durationMs / 1000, 1)}s ·{' '}
                {formatDate(result.scannedAt)}
              </div>

              {result.redirectChain.length > 0 && (
                <div className="mt-3 rounded-xl bg-[var(--surface-2)] p-2.5 text-xs text-[var(--text-muted)]">
                  <div className="font-semibold text-[var(--text)]">{t('result.redirectChain')}</div>
                  <div className="mt-1 break-all font-mono">
                    {result.redirectChain.map((h, i) => (
                      <span key={`${h.url}-${i}`}>
                        {h.url} ({h.status}) →{' '}
                      </span>
                    ))}
                    <span>{result.finalUrl}</span>
                  </div>
                </div>
              )}

              {result.blockedRequests > 0 && (
                <div
                  role="note"
                  className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-[var(--badge-warn-text)]"
                >
                  {t('result.blockedBanner', { count: result.blockedRequests })}
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" loading={rescanning} onClick={() => void handleRescan()}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('result.rescan')}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={handleDownloadJson}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('result.downloadJson')}</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="col-span-2"
                onClick={() => void handleCopyShare()}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('result.copyLink')}</span>
              </Button>
            </div>
          </Card>

          <Card className="animate-fade-up stagger-1 p-5" aria-label={t('result.groupsAria')}>
            <h2 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t('result.groupsHeading')}
            </h2>
            <div className="space-y-3.5">
              {result.groups.map((g) => (
                <ScoreBar
                  key={g.group}
                  label={t(`group.${g.group}`)}
                  points={g.points}
                  maxPoints={g.maxPoints}
                />
              ))}
            </div>
          </Card>
        </aside>

        {/* Right findings column */}
        <section className="animate-fade-up stagger-1 min-w-0">
          <FindingAccordion findings={result.findings} />
        </section>
      </div>
    </div>
  );
}
