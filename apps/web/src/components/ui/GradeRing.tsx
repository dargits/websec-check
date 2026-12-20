import type { Grade } from '@websec/shared';
import { useI18n } from '../../i18n/context';

const GRADE_COLOR: Record<Grade, string> = {
  A: 'var(--grade-a)',
  B: 'var(--grade-b)',
  C: 'var(--grade-c)',
  D: 'var(--grade-d)',
  F: 'var(--grade-f)',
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
  const { t } = useI18n();
  const clamped = Math.max(0, Math.min(100, score));
  const offset = CIRCUMFERENCE * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative inline-flex items-center justify-center"
        aria-label={decorative ? undefined : t('grade.aria', { grade, score })}
        role={decorative ? undefined : 'img'}
      >
        <svg width={size} height={size} viewBox="0 0 112 112" aria-hidden="true" className="-rotate-90">
          <circle cx="56" cy="56" r={RADIUS} fill="none" stroke="var(--border-strong)" strokeWidth="8" />
          <circle
            cx="56"
            cy="56"
            r={RADIUS}
            fill="none"
            stroke={GRADE_COLOR[grade]}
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
      {showLabel && (
        <span className="mt-2 text-sm font-semibold text-[var(--text)]">{t(`grade.${grade}`)}</span>
      )}
    </div>
  );
}
