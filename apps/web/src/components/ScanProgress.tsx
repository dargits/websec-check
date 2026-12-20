import type { ScanStatus } from '@websec/shared';

const STEPS = [
  'Khởi tạo trình duyệt cô lập',
  'Tải trang và kiểm tra HTTPS / chuyển hướng',
  'Phân tích header bảo mật, cookie và tài nguyên',
  'Chấm điểm và tạo hướng dẫn khắc phục',
];

export function ScanProgress({
  status,
  position,
  elapsedSec,
}: {
  status: ScanStatus;
  position?: number;
  elapsedSec: number;
}) {
  const activeStep = status === 'queued' ? 0 : elapsedSec < 3 ? 1 : elapsedSec < 7 ? 2 : 3;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-teal-700 border-t-transparent"
        />
        <h2 className="text-lg font-semibold text-slate-900">
          {status === 'queued'
            ? `Đang chờ trong hàng đợi${position ? ` (vị trí #${position})` : ''}…`
            : 'Đang quét website…'}
        </h2>
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Hệ thống đang mở trang bằng trình duyệt thực (Chromium) ở chế độ chỉ đọc. Thường mất khoảng 3–15 giây.
      </p>
      <ol className="mt-5 space-y-2.5 text-sm">
        {STEPS.map((label, idx) => {
          const done = idx < activeStep;
          const current = idx === activeStep;
          return (
            <li
              key={label}
              className={`flex items-center gap-2.5 ${
                done ? 'text-emerald-800' : current ? 'font-medium text-slate-900' : 'text-slate-400'
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                  done
                    ? 'bg-emerald-100 text-emerald-800'
                    : current
                      ? 'bg-teal-100 text-teal-900'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {done ? '✓' : idx + 1}
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
