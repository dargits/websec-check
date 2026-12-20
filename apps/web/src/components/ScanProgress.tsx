import { Link } from 'react-router';
import { ArrowLeft, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import type { ScanStatus } from '@websec/shared';
import { useI18n } from '../i18n/context';
import { Card } from './ui/Card';

export function ScanProgress({
  status,
  position,
  elapsedSec,
}: {
  status: ScanStatus;
  position?: number;
  elapsedSec: number;
}) {
  const { t, localePath } = useI18n();

  const steps = [
    position ? t('progress.step0Pos', { pos: position }) : t('progress.step0'),
    t('progress.step1'),
    t('progress.step2'),
    t('progress.step3'),
    t('progress.step4'),
  ];

  const activeStep =
    status === 'queued' ? 0 : elapsedSec < 2 ? 1 : elapsedSec < 5 ? 2 : elapsedSec < 8 ? 3 : 4;

  const progressPct = Math.round(((activeStep + 0.5) / steps.length) * 100);

  return (
    <Card role="status" aria-live="polite" className="animate-fade-up mx-auto max-w-2xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="step-active-pulse inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">
              {status === 'queued'
                ? position
                  ? t('progress.queuedPos', { pos: position })
                  : t('progress.queued')
                : t('progress.running')}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">{t('progress.subtitle')}</p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono text-xs text-[var(--text-muted)]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{elapsedSec}s</span>
        </div>
      </div>

      {/* Smooth progress bar (SVG — zero inline style) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 4"
        preserveAspectRatio="none"
        className="mt-5 block h-1.5 w-full overflow-hidden rounded-full"
      >
        <rect x="0" y="0" width="100" height="4" rx="2" fill="var(--surface-2)" />
        <rect
          x="0"
          y="0"
          width={progressPct}
          height="4"
          rx="2"
          fill="var(--accent-from)"
          className="transition-all duration-500 ease-out"
        />
      </svg>

      <ol className="mt-5 space-y-3">
        {steps.map((label, idx) => {
          const done = idx < activeStep;
          const current = idx === activeStep;
          return (
            <li
              key={label}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors ${
                current
                  ? 'step-active-pulse border-cyan-400/40 bg-cyan-500/10 font-semibold text-[var(--text)]'
                  : done
                    ? 'border-emerald-500/20 bg-emerald-500/5 text-[var(--badge-pass-text)]'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/40 text-[var(--text-muted)]'
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              ) : current ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-400" aria-hidden="true" />
              ) : (
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] font-mono text-[10px]">
                  {idx + 1}
                </span>
              )}
              <span>{label}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
        <span>{t('progress.eta')}</span>
        <Link
          to={localePath('/')}
          className="inline-flex min-h-[40px] items-center gap-1.5 font-medium text-[var(--text)] hover:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('progress.cancel')}</span>
        </Link>
      </div>
    </Card>
  );
}
