import { Link } from 'react-router';
import { ArrowLeft, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import type { ScanStatus } from '@websec/shared';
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
  const steps = [
    position ? `Xếp hàng (vị trí #${position})` : 'Xếp hàng',
    'Mở trình duyệt',
    'Tải trang',
    'Phân tích',
    'Chấm điểm',
  ];

  const activeStep =
    status === 'queued' ? 0 : elapsedSec < 2 ? 1 : elapsedSec < 5 ? 2 : elapsedSec < 8 ? 3 : 4;

  return (
    <Card role="status" aria-live="polite" className="mx-auto max-w-2xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">
              {status === 'queued'
                ? `Đang chờ trong hàng đợi${position ? ` (vị trí #${position})` : ''}…`
                : 'Đang quét bảo mật website…'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Mở trang bằng trình duyệt thực (Chromium) ở chế độ chỉ đọc
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono text-xs text-[var(--text-muted)]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{elapsedSec}s</span>
        </div>
      </div>

      <ol className="mt-6 space-y-3">
        {steps.map((label, idx) => {
          const done = idx < activeStep;
          const current = idx === activeStep;
          return (
            <li
              key={label}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors ${
                current
                  ? 'border-cyan-400/40 bg-cyan-500/10 font-semibold text-[var(--text)]'
                  : done
                    ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-400 [data-theme=light]_&:text-emerald-800'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/40 text-[var(--text-muted)]'
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              ) : current ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-400" aria-hidden="true" />
              ) : (
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] text-[10px] font-mono">
                  {idx + 1}
                </span>
              )}
              <span>{label}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
        <span>Thường hoàn tất trong 3–15 giây</span>
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 font-medium text-[var(--text)] hover:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hủy / Quay lại</span>
        </Link>
      </div>
    </Card>
  );
}
