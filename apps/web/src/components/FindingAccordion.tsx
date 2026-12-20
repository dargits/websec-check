import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, Info, XCircle } from 'lucide-react';
import {
  GROUP_LABELS_VI,
  type Finding,
  type FindingFix,
  type FindingGroup,
  type FindingStatus,
} from '@websec/shared';
import { SeverityBadge } from './ui/Badge';
import { Card } from './ui/Card';
import { CodeBlock } from './ui/CodeBlock';

type FixTab = 'nginx' | 'apache' | 'express' | 'note';

const TAB_LABELS: Record<FixTab, string> = {
  nginx: 'Nginx',
  apache: 'Apache',
  express: 'Express',
  note: 'Lưu ý',
};

const GROUPS: readonly FindingGroup[] = ['https', 'headers', 'cookies', 'content', 'disclosure'];

function StatusIcon({ status }: { status: FindingStatus }) {
  if (status === 'pass') {
    return <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-label="Đạt" />;
  }
  if (status === 'warn') {
    return <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" aria-label="Cảnh báo" />;
  }
  if (status === 'fail') {
    return <XCircle className="h-5 w-5 shrink-0 text-rose-400" aria-label="Lỗi" />;
  }
  return <Info className="h-5 w-5 shrink-0 text-sky-400" aria-label="Thông tin" />;
}

function FixPanel({ fix }: { fix: FindingFix }) {
  const tabs = (['nginx', 'apache', 'express', 'note'] as const).filter((k) => Boolean(fix[k]));
  const [active, setActive] = useState<FixTab>(tabs[0] ?? 'note');

  if (tabs.length === 0) return null;
  const content = fix[active] ?? '';

  return (
    <div className="mt-4 space-y-2.5">
      <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        Cách khắc phục
      </div>
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Chọn cấu hình khắc phục">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={active === tab}
            onClick={() => setActive(tab)}
            className={`min-h-[36px] cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              active === tab
                ? 'accent-gradient text-slate-950'
                : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </div>
      {active === 'note' ? (
        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-sm text-[var(--text)]">
          {content}
        </p>
      ) : (
        <CodeBlock code={content} language={TAB_LABELS[active]} />
      )}
    </div>
  );
}

function FindingRow({ finding }: { finding: Finding }) {
  const [open, setOpen] = useState(finding.status === 'fail' || finding.status === 'warn');

  return (
    <Card data-testid={`finding-${finding.id}`} className="overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[var(--surface-2)]/50"
      >
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <StatusIcon status={finding.status} />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--text)]">{finding.title}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <span>{GROUP_LABELS_VI[finding.group]}</span>
              <span aria-hidden="true">·</span>
              <SeverityBadge severity={finding.severity} />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          {finding.maxPoints > 0 && (
            <span className="rounded-lg bg-[var(--surface-2)] px-2 py-1 font-mono text-xs text-[var(--text)]">
              {finding.points}/{finding.maxPoints}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-[var(--text-muted)] transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </div>
      </button>

      {open && (
        <div className="border-t border-[var(--border)] px-4 py-4 text-sm">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Vì sao quan trọng
            </div>
            <p className="mt-1.5 leading-relaxed text-[var(--text)]">{finding.why}</p>
          </div>

          {finding.evidence && (
            <div className="mt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Giá trị ghi nhận
              </div>
              <code className="mt-1.5 block max-w-full overflow-x-auto break-all rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)]">
                {finding.evidence}
              </code>
            </div>
          )}

          {finding.fix && <FixPanel fix={finding.fix} />}
        </div>
      )}
    </Card>
  );
}

export function FindingAccordion({ findings }: { findings: Finding[] }) {
  const [statusFilter, setStatusFilter] = useState<'all' | FindingStatus>('all');
  const [groupFilter, setGroupFilter] = useState<'all' | FindingGroup>('all');

  const counts = {
    all: findings.length,
    fail: findings.filter((f) => f.status === 'fail').length,
    warn: findings.filter((f) => f.status === 'warn').length,
    pass: findings.filter((f) => f.status === 'pass').length,
    info: findings.filter((f) => f.status === 'info').length,
  };

  const filtered = findings.filter((f) => {
    if (statusFilter !== 'all' && f.status !== statusFilter) return false;
    if (groupFilter !== 'all' && f.group !== groupFilter) return false;
    return true;
  });

  const statusChips: readonly { key: 'all' | FindingStatus; label: string }[] = [
    { key: 'all', label: `Tất cả (${counts.all})` },
    { key: 'fail', label: `Lỗi (${counts.fail})` },
    { key: 'warn', label: `Cảnh báo (${counts.warn})` },
    { key: 'pass', label: `Đạt (${counts.pass})` },
    { key: 'info', label: `Thông tin (${counts.info})` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-[var(--text)]">Chi tiết hạng mục kiểm tra</h2>

        {/* Status filter chips — horizontally scrollable on mobile */}
        <div role="group" aria-label="Lọc theo trạng thái" className="flex gap-1.5 overflow-x-auto pb-1">
          {statusChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              aria-pressed={statusFilter === chip.key}
              onClick={() => setStatusFilter(chip.key)}
              className={`min-h-[40px] shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                statusFilter === chip.key
                  ? 'accent-gradient text-slate-950'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Group filter tabs */}
        <div
          role="tablist"
          aria-label="Lọc theo nhóm"
          className="flex gap-1 overflow-x-auto border-b border-[var(--border)] pb-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={groupFilter === 'all'}
            onClick={() => setGroupFilter('all')}
            className={`min-h-[36px] shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium ${
              groupFilter === 'all'
                ? 'bg-[var(--surface-2)] text-[var(--text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            Tất cả nhóm
          </button>
          {GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              role="tab"
              aria-selected={groupFilter === g}
              onClick={() => setGroupFilter(g)}
              className={`min-h-[36px] shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium ${
                groupFilter === g
                  ? 'bg-[var(--surface-2)] text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {GROUP_LABELS_VI[g]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-6 text-center text-sm text-[var(--text-muted)]">
          Không có hạng mục nào khớp bộ lọc đang chọn.
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((finding) => (
            <FindingRow key={finding.id} finding={finding} />
          ))}
        </div>
      )}
    </div>
  );
}
