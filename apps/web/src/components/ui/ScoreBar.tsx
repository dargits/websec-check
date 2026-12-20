import { useI18n } from '../../i18n/context';

export function ScoreBar({ label, points, maxPoints }: { label: string; points: number; maxPoints: number }) {
  const { t } = useI18n();
  const pct = maxPoints > 0 ? Math.max(0, Math.min(100, Math.round((points / maxPoints) * 100))) : 100;
  const fill = pct >= 80 ? 'var(--grade-a)' : pct >= 50 ? 'var(--grade-c)' : 'var(--grade-f)';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--text)]">{label}</span>
        <span className="font-mono text-[var(--text-muted)]">
          {points}/{maxPoints}
        </span>
      </div>
      <svg
        role="progressbar"
        aria-label={t('group.scoreAria', { label })}
        aria-valuenow={points}
        aria-valuemin={0}
        aria-valuemax={maxPoints}
        viewBox="0 0 100 6"
        preserveAspectRatio="none"
        className="block h-2 w-full overflow-hidden rounded-full"
      >
        <rect x="0" y="0" width="100" height="6" rx="3" fill="var(--surface-2)" />
        <rect x="0" y="0" width={pct} height="6" rx="3" fill={fill} className="score-bar-fill" />
      </svg>
    </div>
  );
}
