import { AlertTriangle, CheckCircle2, Lock } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { GradeRing } from './ui/GradeRing';
import { ScoreBar } from './ui/ScoreBar';

export function HeroMockCard() {
  const { t } = useI18n();

  const mockGroups = [
    { label: t('group.https'), points: 25, maxPoints: 25 },
    { label: t('group.headers'), points: 31, maxPoints: 35 },
    { label: t('group.cookies'), points: 15, maxPoints: 15 },
    { label: t('group.content'), points: 15, maxPoints: 15 },
    { label: t('group.disclosure'), points: 10, maxPoints: 10 },
  ];

  const mockFindings = [
    { ok: true, label: 'HSTS max-age=31536000; includeSubDomains', pts: '10/10' },
    { ok: true, label: "CSP default-src 'self'; script-src 'self'", pts: '12/12' },
    { ok: false, label: t('home.mockWarn'), pts: '0/4' },
  ];

  return (
    <div aria-hidden="true" className="mock-float animate-fade-up stagger-2 min-w-0">
      <Card gradient className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <Lock className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-mono text-xs text-[var(--text)]">https://your-site.vn/</span>
          </div>
          <Badge tone="accent">{t('home.mockBadge')}</Badge>
        </div>

        <div className="mt-5 grid items-center gap-5 sm:grid-cols-[124px_1fr]">
          <GradeRing grade="A" score={96} size={116} showLabel={false} decorative />
          <div className="space-y-2.5">
            {mockGroups.map((g) => (
              <ScoreBar key={g.label} label={g.label} points={g.points} maxPoints={g.maxPoints} />
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-2 border-t border-[var(--border)] pt-4">
          {mockFindings.map((f) => (
            <div
              key={f.label}
              className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-2)]/70 px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                {f.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                )}
                <span className="truncate font-mono text-[var(--text)]">{f.label}</span>
              </div>
              <span className="shrink-0 font-mono text-[var(--text-muted)]">{f.pts}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
