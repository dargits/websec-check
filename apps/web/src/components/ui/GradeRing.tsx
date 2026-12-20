import type { Grade } from '@websec/shared';

const GRADE_META: Record<Grade, { colorVar: string; label: string }> = {
  A: { colorVar: 'var(--grade-a)', label: 'Rất tốt' },
  B: { colorVar: 'var(--grade-b)', label: 'Khá tốt' },
  C: { colorVar: 'var(--grade-c)', label: 'Trung bình' },
  D: { colorVar: 'var(--grade-d)', label: 'Yếu' },
  F: { colorVar: 'var(--grade-f)', label: 'Cần khắc phục gấp' },
};

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function GradeRing({
  grade,
  score,
  size = 132,
  showLabel = true,
  decorative = false,
}: {
  grade: Grade;
  score: number;
  size?: number;
  showLabel?: boolean;
  decorative?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const offset = CIRCUMFERENCE * (1 - clamped / 100);
  const meta = GRADE_META[grade];

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative inline-flex items-center justify-center"
        aria-label={decorative ? undefined : `Xếp hạng ${grade}, ${score} trên 100 điểm`}
        role={decorative ? undefined : 'img'}
      >
        <svg width={size} height={size} viewBox="0 0 112 112" aria-hidden="true" className="-rotate-90">
          <circle cx="56" cy="56" r={RADIUS} fill="none" stroke="var(--border-strong)" strokeWidth="8" />
          <circle
            cx="56"
            cy="56"
            r={RADIUS}
            fill="none"
            stroke={meta.colorVar}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE.toFixed(1)}
            strokeDashoffset={offset.toFixed(1)}
            className="grade-ring-arc"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            data-testid={decorative ? undefined : 'grade-badge'}
            className="text-4xl font-extrabold leading-none tracking-tight text-[var(--text)]"
          >
            {grade}
          </span>
          <span className="mt-1 font-mono text-xs font-medium text-[var(--text-muted)]">
            <span data-testid={decorative ? undefined : 'score-value'}>{score}</span>/100
          </span>
        </div>
      </div>
      {showLabel && <span className="mt-2 text-sm font-semibold text-[var(--text)]">{meta.label}</span>}
    </div>
  );
}
