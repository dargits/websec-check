import type { ReactNode } from 'react';
import type { FindingSeverity, FindingStatus } from '@websec/shared';
import { useI18n } from '../../i18n/context';

type BadgeTone = 'pass' | 'warn' | 'fail' | 'info' | 'high' | 'medium' | 'low' | 'neutral' | 'accent';

const TONE_CLASSES: Record<BadgeTone, string> = {
  pass: 'bg-emerald-500/15 text-[var(--badge-pass-text)] border-emerald-500/30',
  warn: 'bg-amber-500/15 text-[var(--badge-warn-text)] border-amber-500/30',
  fail: 'bg-rose-500/15 text-[var(--badge-fail-text)] border-rose-500/30',
  info: 'bg-sky-500/15 text-[var(--badge-info-text)] border-sky-500/30',
  high: 'bg-red-500/15 text-[var(--badge-fail-text)] border-red-500/30',
  medium: 'bg-orange-500/15 text-[var(--badge-warn-text)] border-orange-500/30',
  low: 'bg-yellow-500/15 text-[var(--badge-warn-text)] border-yellow-500/30',
  neutral: 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]',
  accent: 'bg-cyan-500/10 text-[var(--badge-accent-text)] border-cyan-500/30',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: FindingStatus }) {
  const { t } = useI18n();
  return <Badge tone={status}>{t(`status.${status}`)}</Badge>;
}

export function SeverityBadge({ severity }: { severity: FindingSeverity }) {
  const { t } = useI18n();
  return <Badge tone={severity}>{t(`severity.${severity}`)}</Badge>;
}
