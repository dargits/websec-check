import { useState } from 'react';
import { GROUP_LABELS_VI, type Finding, type FindingFix, type FindingStatus } from '@websec/shared';

const STATUS_BADGE: Record<FindingStatus, { label: string; cls: string }> = {
  pass: { label: 'Đạt', cls: 'bg-emerald-100 text-emerald-900' },
  warn: { label: 'Cảnh báo', cls: 'bg-amber-100 text-amber-900' },
  fail: { label: 'Chưa đạt', cls: 'bg-rose-100 text-rose-900' },
  info: { label: 'Thông tin', cls: 'bg-sky-100 text-sky-900' },
};

type FixTab = 'nginx' | 'apache' | 'express' | 'note';

const TAB_LABELS: Record<FixTab, string> = {
  nginx: 'Nginx',
  apache: 'Apache',
  express: 'Express',
  note: 'Lưu ý',
};

function FixPanel({ fix }: { fix: FindingFix }) {
  const tabs = (['nginx', 'apache', 'express', 'note'] as const).filter((k) => Boolean(fix[k]));
  const [active, setActive] = useState<FixTab>(tabs[0] ?? 'note');
  const [copied, setCopied] = useState(false);

  if (tabs.length === 0) return null;
  const content = fix[active] ?? '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  return (
    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Cách khắc phục">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active === tab}
              onClick={() => {
                setActive(tab);
                setCopied(false);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                active === tab ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {TAB_LABELS[tab]}
            </button>
          ))}
        </div>
        {active !== 'note' && (
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            {copied ? 'Đã sao chép ✓' : 'Sao chép'}
          </button>
        )}
      </div>
      {active === 'note' ? (
        <p className="mt-2.5 text-sm text-slate-700">{content}</p>
      ) : (
        <pre className="mt-2.5 overflow-x-auto rounded-md bg-slate-900 p-3 text-xs text-slate-100">
          <code>{content}</code>
        </pre>
      )}
    </div>
  );
}

function FindingRow({ finding }: { finding: Finding }) {
  const [open, setOpen] = useState(finding.status === 'fail' || finding.status === 'warn');
  const badge = STATUS_BADGE[finding.status];

  return (
    <div data-testid={`finding-${finding.id}`} className="rounded-lg border border-slate-200 bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}>
            {badge.label}
          </span>
          <span className="font-medium text-slate-900">{finding.title}</span>
          <span className="text-xs text-slate-500">({GROUP_LABELS_VI[finding.group]})</span>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          {finding.maxPoints > 0 && (
            <span className="font-mono text-xs text-slate-600">
              {finding.points}/{finding.maxPoints}
            </span>
          )}
          <span aria-hidden="true" className="text-slate-400">
            {open ? '▲' : '▼'}
          </span>
        </div>
      </button>

      {open && (
        <div className="border-t border-slate-100 px-4 py-3 text-sm">
          <p className="text-slate-700">{finding.why}</p>
          {finding.evidence && (
            <div className="mt-2.5">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Giá trị ghi nhận
              </div>
              <code className="mt-1 block break-all rounded bg-slate-100 px-2.5 py-1.5 text-xs text-slate-800">
                {finding.evidence}
              </code>
            </div>
          )}
          {finding.fix && <FixPanel fix={finding.fix} />}
        </div>
      )}
    </div>
  );
}

export function FindingAccordion({ findings }: { findings: Finding[] }) {
  const [filter, setFilter] = useState<'all' | 'issues' | 'pass'>('all');

  const filtered = findings.filter((f) => {
    if (filter === 'issues') return f.status === 'fail' || f.status === 'warn';
    if (filter === 'pass') return f.status === 'pass';
    return true;
  });

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">Chi tiết các hạng mục kiểm tra</h2>
        <div className="flex gap-1 text-xs">
          {(
            [
              ['all', `Tất cả (${findings.length})`],
              [
                'issues',
                `Cần chú ý (${findings.filter((f) => f.status === 'fail' || f.status === 'warn').length})`,
              ],
              ['pass', `Đạt (${findings.filter((f) => f.status === 'pass').length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-md px-2.5 py-1.5 font-medium ${
                filter === key
                  ? 'bg-teal-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
          Không có hạng mục nào khớp bộ lọc này.
        </p>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((finding) => (
            <FindingRow key={finding.id} finding={finding} />
          ))}
        </div>
      )}
    </div>
  );
}
