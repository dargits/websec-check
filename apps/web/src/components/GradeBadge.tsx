import type { Grade } from '@websec/shared';

const GRADE_STYLES: Record<Grade, { bg: string; ring: string; label: string }> = {
  A: { bg: 'bg-emerald-700 text-white', ring: 'ring-emerald-200', label: 'Rất tốt' },
  B: { bg: 'bg-teal-700 text-white', ring: 'ring-teal-200', label: 'Khá tốt' },
  C: { bg: 'bg-amber-600 text-white', ring: 'ring-amber-200', label: 'Trung bình' },
  D: { bg: 'bg-orange-700 text-white', ring: 'ring-orange-200', label: 'Yếu' },
  F: { bg: 'bg-rose-700 text-white', ring: 'ring-rose-200', label: 'Cần khắc phục gấp' },
};

export function GradeBadge({ grade, score }: { grade: Grade; score: number }) {
  const style = GRADE_STYLES[grade];
  return (
    <div className="flex items-center gap-4">
      <div
        data-testid="grade-badge"
        aria-label={`Xếp hạng ${grade}, ${score} trên 100 điểm`}
        className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-4xl font-extrabold shadow-sm ring-4 ${style.bg} ${style.ring}`}
      >
        {grade}
      </div>
      <div>
        <div className="text-2xl font-bold text-slate-900">
          <span data-testid="score-value">{score}</span>
          <span className="text-base font-normal text-slate-500"> / 100 điểm</span>
        </div>
        <div className="text-sm font-medium text-slate-700">{style.label}</div>
      </div>
    </div>
  );
}
