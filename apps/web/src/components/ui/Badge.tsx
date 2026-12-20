import type { ReactNode } from 'react';
import type { FindingSeverity, FindingStatus } from '@websec/shared';

type BadgeTone = 'pass' | 'warn' | 'fail' | 'info' | 'high' | 'medium' | 'low' | 'neutral' | 'accent';

const TONE_CLASSES: Record<BadgeTone, string> = {
  pass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 [data-theme=light]_&:text-emerald-800',
  warn: 'bg-amber-500/15 text-amber-300 border-amber-500/30 [data-theme=light]_&:text-amber-800',
  fail: 'bg-rose-500/15 text-rose-400 border-rose-500/30 [data-theme=light]_&:text-rose-800',
  info: 'bg-sky-500/15 text-sky-300 border-sky-500/30 [data-theme=light]_&:text-sky-800',
  high: 'bg-red-500/15 text-red-400 border-red-500/30 [data-theme=light]_&:text-red-800',
  medium: 'bg-orange-500/15 text-orange-300 border-orange-500/30 [data-theme=light]_&:text-orange-800',
  low: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30 [data-theme=light]_&:text-yellow-800',
  neutral: 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]',
  accent: 'bg-cyan-500/10 text-cyan-300 border-cyan-400/30 [data-theme=light]_&:text-cyan-800',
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

const STATUS_LABELS: Record<FindingStatus, string> = {
  pass: 'Đạt',
  warn: 'Cảnh báo',
  fail: 'Lỗi',
  info: 'Thông tin',
};

const SEVERITY_LABELS: Record<FindingSeverity, string> = {
  high: 'Cao',
  medium: 'Trung bình',
  low: 'Thấp',
  info: 'Thông tin',
};

export function StatusBadge({ status }: { status: FindingStatus }) {
  return <Badge tone={status}>{STATUS_LABELS[status]}</Badge>;
}

export function SeverityBadge({ severity }: { severity: FindingSeverity }) {
  return <Badge tone={severity}>{SEVERITY_LABELS[severity]}</Badge>;
}
