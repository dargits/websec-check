import { AlertTriangle, CheckCircle2, Lock } from 'lucide-react';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { GradeRing } from './ui/GradeRing';
import { ScoreBar } from './ui/ScoreBar';

const MOCK_GROUPS = [
  { label: 'HTTPS', points: 25, maxPoints: 25 },
  { label: 'Header bảo mật', points: 31, maxPoints: 35 },
  { label: 'Cookie', points: 15, maxPoints: 15 },
  { label: 'Nội dung', points: 15, maxPoints: 15 },
  { label: 'Lộ thông tin', points: 10, maxPoints: 10 },
];

const MOCK_FINDINGS = [
  { ok: true, label: 'HSTS max-age=31536000; includeSubDomains', pts: '10/10' },
  { ok: true, label: "CSP default-src 'self'; script-src 'self'", pts: '12/12' },
  { ok: false, label: 'Thiếu header Permissions-Policy', pts: '0/4' },
];

export function HeroMockCard() {
  return (
    <div aria-hidden="true" className="mock-float min-w-0">
      <Card gradient className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <Lock className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-mono text-xs text-[var(--text)]">https://your-site.vn/</span>
          </div>
          <Badge tone="accent">Báo cáo mẫu</Badge>
        </div>

        <div className="mt-5 grid items-center gap-5 sm:grid-cols-[124px_1fr]">
          <GradeRing grade="A" score={96} size={116} showLabel={false} decorative />
          <div className="space-y-2.5">
            {MOCK_GROUPS.map((g) => (
              <ScoreBar key={g.label} label={g.label} points={g.points} maxPoints={g.maxPoints} />
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-2 border-t border-[var(--border)] pt-4">
          {MOCK_FINDINGS.map((f) => (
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
