import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Fingerprint,
  Globe,
  Info,
  Lock,
  Monitor,
  Paintbrush,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Type,
  Volume2,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { useI18n } from '../i18n/context';
import type { TranslationKey } from '../i18n/vi';
import { analyzeFingerprint } from '../lib/fingerprint/analyze';
import { collectAllSignals } from '../lib/fingerprint/collectors';
import {
  clearStoredFingerprint,
  readRememberOptIn,
  readStoredFingerprintHash,
  saveFingerprintHash,
  setRememberOptIn,
} from '../lib/fingerprint/storage';
import type {
  CollectedSignals,
  ConsistencyStatus,
  FingerprintAnalysis,
  SignalGroup,
  SignalResult,
  TrackabilityLevel,
} from '../lib/fingerprint/types';

type TabKey = 'trackability' | 'consistency' | 'automation' | 'all';

const SIGNAL_GROUPS: readonly SignalGroup[] = [
  'browser',
  'locale',
  'screen',
  'hardware',
  'graphics',
  'audio',
  'fonts',
  'privacy',
  'network',
  'automation',
];

function formatSignalValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number' || typeof val === 'string') return String(val);
  return JSON.stringify(val);
}

function ValueCell({ item }: { item: SignalResult }) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);

  if (!item.supported) {
    return <span className="text-xs italic text-[var(--text-muted)]">{t('fp.unsupported')}</span>;
  }
  const str = formatSignalValue(item.value);
  const isLong = str.length > 90;
  const shown = isLong && !expanded ? `${str.slice(0, 90)}…` : str;

  return (
    <div className="min-w-0">
      <code className="block break-all text-xs text-[var(--text)]">{shown}</code>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 cursor-pointer text-xs font-medium text-[var(--badge-accent-text)] hover:underline"
        >
          {expanded ? t('fp.collapse') : t('fp.expand')}
        </button>
      )}
    </div>
  );
}

function LevelBadge({ level }: { level: TrackabilityLevel }) {
  const { t } = useI18n();
  const tone = level === 'high' ? 'fail' : level === 'medium' ? 'warn' : 'pass';
  return (
    <Badge tone={tone} className="px-3.5 py-1 text-sm">
      {t(`fp.level.${level}`)}
    </Badge>
  );
}

function TrackabilitySignalIcon({ id }: { id: string }) {
  const cls = 'mt-0.5 h-4 w-4 shrink-0 text-[var(--badge-accent-text)]';
  switch (id) {
    case 'canvas_exposed':
      return <Paintbrush className={cls} aria-hidden="true" />;
    case 'webgl_exposed':
      return <Monitor className={cls} aria-hidden="true" />;
    case 'audio_exposed':
      return <Volume2 className={cls} aria-hidden="true" />;
    case 'fonts_many':
      return <Type className={cls} aria-hidden="true" />;
    case 'hardware_exposed':
      return <Cpu className={cls} aria-hidden="true" />;
    default:
      return <Globe className={cls} aria-hidden="true" />;
  }
}

function ConsistencyIcon({ status }: { status: ConsistencyStatus }) {
  if (status === 'pass')
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />;
  if (status === 'warn')
    return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />;
  return <Info className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />;
}

export default function FingerprintPage() {
  const { t, localePath } = useI18n();
  const { showToast } = useToast();
  const [runId, setRunId] = useState(0);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState({ done: 0, total: 10 });
  const [signals, setSignals] = useState<CollectedSignals | null>(null);
  const [analysis, setAnalysis] = useState<FingerprintAnalysis | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('trackability');
  const [copiedId, setCopiedId] = useState(false);

  const [remember, setRemember] = useState<boolean>(false);
  const [previousHash, setPreviousHash] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const optedIn = readRememberOptIn();
      const priorHash = optedIn ? readStoredFingerprintHash() : null;
      const collected = await collectAllSignals((done, total) => {
        if (!cancelled) setProgress({ done, total });
      });
      if (cancelled) return;
      const analyzed = await analyzeFingerprint(collected);
      if (cancelled) return;

      setRemember(optedIn);
      setPreviousHash(priorHash);
      if (optedIn) {
        saveFingerprintHash(analyzed.fingerprintId);
      }
      setSignals(collected);
      setAnalysis(analyzed);
      setLoading(false);
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [runId]);

  const handleRerun = () => {
    setLoading(true);
    setProgress({ done: 0, total: 10 });
    setRunId((n) => n + 1);
  };

  const handleToggleRemember = () => {
    const next = !remember;
    setRemember(next);
    setRememberOptIn(next);
    if (next && analysis) {
      saveFingerprintHash(analysis.fingerprintId);
    } else if (!next) {
      setPreviousHash(null);
    }
  };

  const handleClearStored = () => {
    clearStoredFingerprint();
    setRemember(false);
    setPreviousHash(null);
    showToast(t('fp.clearedToast'));
  };

  const handleCopyId = async () => {
    if (!analysis) return;
    try {
      await navigator.clipboard.writeText(analysis.fingerprintId);
      setCopiedId(true);
      showToast(t('fp.copiedIdToast'));
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyJson = async () => {
    if (!signals || !analysis) return;
    try {
      const payload = {
        fingerprintId: analysis.fingerprintId,
        trackability: analysis.trackability,
        consistency: analysis.consistency,
        automationSignals: analysis.automationSignals,
        signals: signals.items,
      };
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      showToast(t('fp.copiedJsonToast'));
    } catch {
      // ignore
    }
  };

  const meterColor =
    analysis?.trackability.level === 'high'
      ? 'var(--grade-f)'
      : analysis?.trackability.level === 'medium'
        ? 'var(--grade-c)'
        : 'var(--grade-a)';

  const progressPct = Math.round((progress.done / Math.max(1, progress.total)) * 100);

  return (
    <div>
      {/* Hero header */}
      <section className="hero-backdrop border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="animate-fade-up min-w-0">
              <Badge tone="accent" className="mb-3">
                <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('fp.eyebrow')}</span>
              </Badge>
              <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
                {t('fp.title')}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
                {t('fp.subtitle')}
              </p>
            </div>
            <Button onClick={handleRerun} loading={loading} className="w-full sm:w-auto">
              {!loading && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
              <span>{loading ? t('fp.running') : t('fp.rerun')}</span>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-8 sm:px-6 lg:py-12">
        {/* Live status region for screen readers */}
        <div role="status" aria-live="polite" className="sr-only">
          {loading
            ? t('fp.collectingProgress', { done: progress.done, total: progress.total })
            : t('fp.completedAria')}
        </div>

        {/* Progressive loading state */}
        {loading && !analysis && (
          <div className="space-y-5">
            <Card className="p-6">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{t('fp.collectingProgress', { done: progress.done, total: progress.total })}</span>
                <span className="font-mono">{progressPct}%</span>
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 0 100 4"
                preserveAspectRatio="none"
                className="mt-2.5 block h-1.5 w-full overflow-hidden rounded-full"
              >
                <rect x="0" y="0" width="100" height="4" rx="2" fill="var(--surface-2)" />
                <rect
                  x="0"
                  y="0"
                  width={progressPct}
                  height="4"
                  rx="2"
                  fill="var(--accent-from)"
                  className="transition-all duration-300 ease-out"
                />
              </svg>
            </Card>
            <Skeleton className="h-40 w-full rounded-2xl" />
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-44 w-full rounded-2xl" />
              <Skeleton className="h-44 w-full rounded-2xl" />
            </div>
          </div>
        )}

        {analysis && signals && (
          <>
            {/* Verdict summary card */}
            <Card gradient data-testid="fp-verdict" className="animate-fade-up p-6 sm:p-7">
              <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
                <div className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t('fp.trackabilityLabel')}
                    </span>
                    <LevelBadge level={analysis.trackability.level} />
                  </div>

                  {/* Animated trackability meter */}
                  <svg
                    role="progressbar"
                    aria-label={t('fp.trackabilityLabel')}
                    aria-valuenow={analysis.trackability.meterPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    viewBox="0 0 100 6"
                    preserveAspectRatio="none"
                    className="block h-2.5 w-full max-w-md overflow-hidden rounded-full"
                  >
                    <rect x="0" y="0" width="100" height="6" rx="3" fill="var(--surface-2)" />
                    <rect
                      x="0"
                      y="0"
                      width={analysis.trackability.meterPercent}
                      height="6"
                      rx="3"
                      fill={meterColor}
                      className="score-bar-fill"
                    />
                  </svg>

                  <p className="text-sm font-medium text-[var(--text)]">
                    {t('fp.counters', {
                      exposed: analysis.trackability.exposedCount,
                      warns: analysis.consistencyWarnCount,
                      auto: analysis.automationSignals.length,
                    })}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{t('fp.disclaimer')}</p>
                </div>

                {/* Fingerprint ID + opt-in compare */}
                <div className="min-w-0 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('fp.idLabel')}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <code
                      data-testid="fp-id"
                      className="truncate font-mono text-lg font-bold tracking-wider text-[var(--text)]"
                    >
                      {analysis.fingerprintId}
                    </code>
                    <button
                      type="button"
                      aria-label={t('fp.copyIdAria')}
                      onClick={() => void handleCopyId()}
                      className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text)] hover:border-cyan-400/50"
                    >
                      {copiedId ? (
                        <>
                          <Check className="check-pop h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                          <span>{t('common.copied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('common.copy')}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Opt-in remember toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
                    <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-[var(--text)]">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={handleToggleRemember}
                        className="h-4 w-4 accent-cyan-400"
                      />
                      <span>{t('fp.rememberToggle')}</span>
                    </label>
                    {remember && (
                      <button
                        type="button"
                        onClick={handleClearStored}
                        className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 text-xs font-medium text-[var(--badge-fail-text)] hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('fp.clearStored')}</span>
                      </button>
                    )}
                  </div>

                  {remember && (
                    <p className="text-xs text-[var(--text-muted)]">
                      {previousHash
                        ? previousHash === analysis.fingerprintId
                          ? t('fp.compareSame')
                          : t('fp.compareDiff')
                        : t('fp.compareSaved')}
                    </p>
                  )}
                </div>
              </div>
            </Card>

            {/* Clarification: Trackability vs Consistency */}
            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-3 text-xs leading-relaxed text-[var(--text-muted)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
              <p>{t('fp.trackVsConsNote')}</p>
            </div>

            {/* Tabs */}
            <div
              role="tablist"
              aria-label={t('fp.tabsAria')}
              className="flex gap-1.5 overflow-x-auto border-b border-[var(--border)] pb-2"
            >
              {(
                [
                  ['trackability', t('fp.tabTrackability')],
                  ['consistency', t('fp.tabConsistency', { warns: analysis.consistencyWarnCount })],
                  ['automation', t('fp.tabAutomation', { count: analysis.automationSignals.length })],
                  ['all', t('fp.tabAll', { count: signals.items.length })],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === key}
                  onClick={() => setActiveTab(key)}
                  className={`min-h-[44px] shrink-0 cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    activeTab === key
                      ? 'accent-gradient text-slate-950'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Tab 1: Trackability breakdown */}
            {activeTab === 'trackability' && (
              <div className="space-y-5">
                <Card className="min-w-0 p-6">
                  <h2 className="text-base font-bold text-[var(--text)]">{t('fp.exposedHeading')}</h2>
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {analysis.trackability.rules
                      .filter((r) => r.kind === 'exposed')
                      .map((r) => (
                        <li
                          key={r.id}
                          className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border px-4 py-3 ${
                            r.active
                              ? 'border-amber-500/30 bg-amber-500/10 text-[var(--text)]'
                              : 'border-emerald-500/25 bg-emerald-500/5 text-[var(--text)]'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <TrackabilitySignalIcon id={r.id} />
                            <div className="min-w-0">
                              <div className="font-semibold text-[var(--text)]">
                                {t(`fp.sig.${r.id}.title` as TranslationKey)}
                              </div>
                              <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
                                {t(`fp.sig.${r.id}.why` as TranslationKey)}
                              </p>
                            </div>
                          </div>
                          <Badge tone={r.active ? 'warn' : 'pass'} className="shrink-0">
                            {r.active ? t('fp.signalStatus.exposed') : t('fp.signalStatus.protected')}
                          </Badge>
                        </li>
                      ))}
                  </ul>
                </Card>

                <Card className="min-w-0 p-6">
                  <h2 className="text-base font-bold text-[var(--text)]">{t('fp.protectionsHeading')}</h2>
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {analysis.trackability.rules
                      .filter((r) => r.kind === 'protection')
                      .map((r) => (
                        <li
                          key={r.id}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                            r.active
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-[var(--text)]'
                              : 'border-[var(--border)] bg-[var(--surface-2)]/40 text-[var(--text-muted)]'
                          }`}
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            {r.active ? (
                              <ShieldCheck
                                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <Info
                                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                                aria-hidden="true"
                              />
                            )}
                            <span>{t(`fp.rule.${r.id}` as TranslationKey)}</span>
                          </div>
                          <Badge tone={r.active ? 'pass' : 'neutral'} className="shrink-0">
                            {r.active ? t('fp.signalStatus.detected') : t('fp.signalStatus.notDetected')}
                          </Badge>
                        </li>
                      ))}
                  </ul>

                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2.5 text-xs font-medium text-[var(--text)]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>{t('fp.reduceToLowNote')}</span>
                  </div>
                </Card>
              </div>
            )}

            {/* Tab 2: Consistency checklist */}
            {activeTab === 'consistency' && (
              <div className="space-y-3">
                {analysis.consistency.map((c) => (
                  <Card key={c.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <ConsistencyIcon status={c.status} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[var(--text)]">
                            {t(`fp.check.${c.id}` as TranslationKey)}
                          </div>
                          {c.evidence && (
                            <code className="mt-1 block break-all text-xs text-[var(--text-muted)]">
                              {c.evidence}
                            </code>
                          )}
                          {c.id === 'intl_language' && c.status === 'info' && (
                            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                              {t('fp.check.intl_language.infoNote')}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge
                        tone={
                          c.status === 'pass'
                            ? 'pass'
                            : c.status === 'warn'
                              ? 'warn'
                              : c.status === 'info'
                                ? 'info'
                                : 'neutral'
                        }
                      >
                        {t(`fp.checkStatus.${c.status}` as TranslationKey)}
                      </Badge>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* Tab 3: Automation signals */}
            {activeTab === 'automation' && (
              <div data-testid="fp-automation-panel" className="space-y-4">
                <p className="text-sm text-[var(--text-muted)]">{t('fp.autoIntro')}</p>
                {analysis.automationSignals.length === 0 ? (
                  <Card className="p-6 text-sm text-[var(--text)]">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                      <span>{t('fp.autoNone')}</span>
                    </div>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {analysis.automationSignals.map((sig) => (
                      <Card key={sig} data-testid={`fp-auto-${sig}`} className="p-5">
                        <div className="flex items-start gap-3">
                          <Bot className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
                          <div>
                            <h3 className="text-sm font-bold text-[var(--text)]">
                              {t(`fp.auto.${sig}.title` as TranslationKey)}
                            </h3>
                            <p className="mt-1 text-sm text-[var(--text-muted)]">
                              {t(`fp.auto.${sig}.desc` as TranslationKey)}
                            </p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 4: All parameters grouped */}
            {activeTab === 'all' && (
              <div className="space-y-5">
                <div className="flex justify-end">
                  <Button variant="secondary" size="sm" onClick={() => void handleCopyJson()}>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('fp.copyJson')}</span>
                  </Button>
                </div>

                {SIGNAL_GROUPS.map((group) => {
                  const groupItems = signals.items.filter((i) => i.group === group);
                  if (groupItems.length === 0) return null;
                  return (
                    <Card key={group} className="overflow-hidden">
                      <div className="border-b border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm font-bold text-[var(--text)]">
                        {t(`fp.group.${group}` as TranslationKey)}
                      </div>

                      {/* Desktop table */}
                      <div className="hidden md:block">
                        <table className="w-full border-collapse text-left text-sm">
                          <thead>
                            <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                              <th className="w-56 px-4 py-2.5 font-semibold">{t('fp.colSignal')}</th>
                              <th className="px-4 py-2.5 font-semibold">{t('fp.colValue')}</th>
                              <th className="w-32 px-4 py-2.5 font-semibold">{t('fp.colDistinct')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {groupItems.map((item) => (
                              <tr
                                key={item.id}
                                className="border-b border-[var(--border)] align-top last:border-0"
                              >
                                <td className="px-4 py-3 font-mono text-xs text-[var(--text-muted)]">
                                  {item.id}
                                </td>
                                <td className="px-4 py-3">
                                  <ValueCell item={item} />
                                </td>
                                <td className="px-4 py-3">
                                  <Badge
                                    tone={
                                      item.distinctiveness === 'high'
                                        ? 'warn'
                                        : item.distinctiveness === 'medium'
                                          ? 'info'
                                          : 'neutral'
                                    }
                                  >
                                    {t(`fp.distinct.${item.distinctiveness}` as TranslationKey)}
                                  </Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile stacked cards */}
                      <div className="divide-y divide-[var(--border)] md:hidden">
                        {groupItems.map((item) => (
                          <div key={item.id} className="space-y-1.5 p-4">
                            <div className="flex items-center justify-between gap-2">
                              <code className="text-xs font-semibold text-[var(--text-muted)]">
                                {item.id}
                              </code>
                              <Badge
                                tone={
                                  item.distinctiveness === 'high'
                                    ? 'warn'
                                    : item.distinctiveness === 'medium'
                                      ? 'info'
                                      : 'neutral'
                                }
                              >
                                {t(`fp.distinct.${item.distinctiveness}` as TranslationKey)}
                              </Badge>
                            </div>
                            <ValueCell item={item} />
                          </div>
                        ))}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Privacy hardening advice (NO spoofing / evasion tips) */}
            <Card className="p-6">
              <div className="flex items-center gap-2.5">
                <Lock className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <h2 className="text-base font-bold text-[var(--text)]">{t('fp.hardenTitle')}</h2>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-muted)]">
                <li>{t('fp.harden1')}</li>
                <li>{t('fp.harden2')}</li>
                <li>{t('fp.harden3')}</li>
                <li>{t('fp.harden4')}</li>
              </ul>
              <div className="mt-4 border-t border-[var(--border)] pt-3">
                <Link
                  to={localePath('/privacy')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[var(--badge-accent-text)] hover:underline"
                >
                  <span>{t('fp.crossPrivacy')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
