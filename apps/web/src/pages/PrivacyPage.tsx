import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Globe,
  Info,
  Laptop,
  Lock,
  Radio,
  RefreshCw,
} from 'lucide-react';
import type { IpInfo } from '@websec/shared';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { useI18n } from '../i18n/context';
import { ApiRequestError, getIpInfo } from '../lib/api';
import {
  checkTimezoneConsistency,
  countryFlag,
  formatTimezoneDisplay,
  type TimezoneCheckResult,
} from '../lib/consistency';
import { collectWebRtcCandidates, evaluateWebRtc, type WebRtcEvaluation } from '../lib/webrtc';

interface PrivacyReport {
  ipInfo: IpInfo;
  webrtc: WebRtcEvaluation;
  timezone: TimezoneCheckResult;
  languages: string[];
}

function StatusGlyph({ status }: { status: 'ok' | 'warn' | 'info' | 'none' }) {
  const { t } = useI18n();
  if (status === 'ok') {
    return <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-label={t('status.pass')} />;
  }
  if (status === 'warn') {
    return <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" aria-label={t('status.warn')} />;
  }
  return <Info className="h-5 w-5 shrink-0 text-sky-400" aria-label={t('status.info')} />;
}

function FixAccordion({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4 border-t border-[var(--border)] pt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[40px] w-full cursor-pointer items-center justify-between text-xs font-semibold text-[var(--badge-accent-text)] hover:underline"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      <div className="accordion-panel" data-open={open ? 'true' : 'false'}>
        <div className="accordion-inner">
          <div className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  const { showToast } = useToast();
  const { t, localePath, localizeError } = useI18n();
  const [runId, setRunId] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ code?: string; message?: string } | null>(null);
  const [report, setReport] = useState<PrivacyReport | null>(null);
  const [copiedIp, setCopiedIp] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function execute() {
      try {
        const [ipInfo, rtcRaw] = await Promise.all([getIpInfo(), collectWebRtcCandidates(5_000)]);
        if (cancelled) return;
        const webrtc = evaluateWebRtc(rtcRaw.candidates, ipInfo.ip, ipInfo.family, rtcRaw.available);
        const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        const timezone = checkTimezoneConsistency(
          browserTz,
          ipInfo.country?.code ?? null,
          ipInfo.country?.name ?? null,
        );
        const languages =
          navigator.languages && navigator.languages.length > 0
            ? [...navigator.languages]
            : navigator.language
              ? [navigator.language]
              : [];

        setReport({ ipInfo, webrtc, timezone, languages });
      } catch (err: unknown) {
        if (cancelled) return;
        if (err instanceof ApiRequestError) {
          setError({ code: err.code, message: err.message });
        } else {
          setError({ code: 'REQUEST_FAILED' });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void execute();
    return () => {
      cancelled = true;
    };
  }, [runId]);

  const handleRerun = () => {
    setLoading(true);
    setError(null);
    setRunId((n) => n + 1);
  };

  const handleCopyIp = async (ip: string) => {
    try {
      await navigator.clipboard.writeText(ip);
      setCopiedIp(true);
      showToast(t('common.copiedIpToast'));
      window.setTimeout(() => setCopiedIp(false), 1800);
    } catch {
      // ignore
    }
  };

  const formatHostMessage = (rtc: WebRtcEvaluation) => {
    switch (rtc.hostKind) {
      case 'blocked':
        return t('privacy.rtcHostBlocked');
      case 'exposed_local':
        return t('privacy.rtcHostExposed', { ips: rtc.exposedLocalIps.join(', ') });
      case 'mdns_hidden':
        return t('privacy.rtcHostMdns');
      default:
        return t('privacy.rtcHostNone');
    }
  };

  const formatSrflxMessage = (rtc: WebRtcEvaluation, httpFamily: 4 | 6) => {
    switch (rtc.srflxKind) {
      case 'blocked':
        return t('privacy.rtcSrflxBlocked');
      case 'private_http_ip':
        return t('privacy.rtcSrflxPrivateHttp');
      case 'leak':
        return t('privacy.rtcSrflxLeak', { ips: rtc.srflxIps.join(', ') });
      case 'match':
        return t('privacy.rtcSrflxMatch', { ips: rtc.srflxIps.join(', ') });
      case 'diff_family':
        return t('privacy.rtcSrflxDiffFamily', { ips: rtc.srflxIps.join(', '), family: httpFamily });
      case 'found_no_http':
        return t('privacy.rtcSrflxFoundNoHttp', { ips: rtc.srflxIps.join(', ') });
      default:
        return t('privacy.rtcSrflxNone');
    }
  };

  const formatTimezoneMessage = (tz: TimezoneCheckResult) => {
    const displayTz = formatTimezoneDisplay(tz.browserTimezone, tz.canonicalTimezone);
    switch (tz.kind) {
      case 'no_country':
        return t('privacy.tzNoCountry');
      case 'no_list':
        return t('privacy.tzNoList', { country: tz.countryLabel });
      case 'match':
        return t('privacy.tzMatch', { tz: displayTz, country: tz.countryLabel });
      case 'offset_match':
        return t('privacy.tzOffsetMatch', { tz: displayTz, country: tz.countryLabel });
      case 'mismatch':
        return t('privacy.tzMismatch', { tz: displayTz, country: tz.countryLabel });
    }
  };

  const issues: string[] = report
    ? [
        ...report.webrtc.issues.map((code) =>
          code === 'local_ip' ? t('privacy.issueLocalIp') : t('privacy.issueSrflxLeak'),
        ),
        ...(report.timezone.status === 'warn' ? [t('privacy.issueTimezone')] : []),
      ]
    : [];

  return (
    <div>
      {/* Hero header */}
      <section className="hero-backdrop border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="animate-fade-up">
              <Badge tone="accent" className="mb-3">
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('privacy.eyebrow')}</span>
              </Badge>
              <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
                {t('privacy.title')}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
                {t('privacy.subtitle')}
              </p>
            </div>
            <Button onClick={handleRerun} loading={loading} className="w-full sm:w-auto">
              {!loading && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
              <span>{loading ? t('privacy.running') : t('privacy.rerun')}</span>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-8 sm:px-6 lg:py-12">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-[var(--badge-fail-text)]"
          >
            {localizeError(error.code, error.message)}
          </div>
        )}

        {loading && !report && (
          <div role="status" aria-live="polite" className="space-y-6">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <div className="grid gap-5 md:grid-cols-2">
              <Skeleton className="h-56 w-full rounded-2xl" />
              <Skeleton className="h-56 w-full rounded-2xl" />
              <Skeleton className="h-48 w-full rounded-2xl" />
              <Skeleton className="h-48 w-full rounded-2xl" />
            </div>
          </div>
        )}

        {report && (
          <>
            {/* Verdict banner */}
            <Card
              data-testid="privacy-verdict"
              className={`animate-fade-up p-6 sm:p-7 ${
                issues.length === 0
                  ? 'verdict-glow-ok border-emerald-500/35 bg-emerald-500/10'
                  : 'verdict-glow-warn border-amber-500/35 bg-amber-500/10'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {issues.length === 0 ? (
                  <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-400" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-7 w-7 shrink-0 text-amber-400" aria-hidden="true" />
                )}
                <div>
                  <h2 className="text-xl font-bold text-[var(--text)]">
                    {issues.length === 0
                      ? t('privacy.verdictOk')
                      : t('privacy.verdictWarn', { count: issues.length })}
                  </h2>
                  {issues.length === 0 ? (
                    <p className="mt-1 text-sm text-[var(--text-muted)]">{t('privacy.verdictOkBody')}</p>
                  ) : (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text)]">
                      {issues.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Card>

            {/* 2-column detail cards */}
            <div className="grid gap-5 md:grid-cols-2">
              {/* 1. Public IP card */}
              <Card data-testid="ip-card" className="animate-fade-up stagger-1 min-w-0 p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Globe className="h-5 w-5 text-[var(--badge-accent-text)]" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[var(--text)]">{t('privacy.ipCardTitle')}</h2>
                  </div>
                  <Badge tone="accent">IPv{report.ipInfo.family}</Badge>
                </div>

                {report.webrtc.httpIpIsPrivate ? (
                  <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text-muted)]">
                    <div data-testid="ip-value" className="font-mono text-xs text-[var(--text)]">
                      {report.ipInfo.ip}
                    </div>
                    <p className="mt-1 text-xs">{t('privacy.ipPrivateNotice', { ip: report.ipInfo.ip })}</p>
                  </div>
                ) : (
                  <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3">
                    <span
                      data-testid="ip-value"
                      className="break-all font-mono text-base font-semibold text-[var(--text)]"
                    >
                      {report.ipInfo.ip}
                    </span>
                    <button
                      type="button"
                      aria-label={t('privacy.copyIpAria')}
                      onClick={() => void handleCopyIp(report.ipInfo.ip)}
                      className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text)] transition-colors hover:border-cyan-400/50"
                    >
                      {copiedIp ? (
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
                )}

                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">{t('privacy.country')}</dt>
                    <dd className="text-right font-medium text-[var(--text)]">
                      {report.ipInfo.country
                        ? `${countryFlag(report.ipInfo.country.code)} ${report.ipInfo.country.name} (${report.ipInfo.country.code})`
                        : t('common.unknown')}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">{t('privacy.asn')}</dt>
                    <dd className="text-right font-medium text-[var(--text)]">
                      {report.ipInfo.asn
                        ? `AS${report.ipInfo.asn.number} · ${report.ipInfo.asn.org}`
                        : t('common.unknown')}
                    </dd>
                  </div>
                </dl>

                <FixAccordion title={t('privacy.learnMore')}>{t('privacy.ipFixBody')}</FixAccordion>
              </Card>

              {/* 2. WebRTC public leak (srflx) card */}
              <Card data-testid="webrtc-card" className="animate-fade-up stagger-2 min-w-0 p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Radio className="h-5 w-5 text-[var(--badge-accent-text)]" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[var(--text)]">{t('privacy.webrtcTitle')}</h2>
                  </div>
                  <StatusGlyph status={report.webrtc.srflxStatus} />
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">
                  {formatSrflxMessage(report.webrtc, report.ipInfo.family)}
                </p>

                {report.webrtc.candidates.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t('privacy.candidatesHeading')}
                    </div>
                    <ul className="space-y-1.5">
                      {report.webrtc.candidates.map((c) => (
                        <li
                          key={`${c.type}-${c.address}-${c.protocol}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Badge tone={c.type === 'srflx' ? 'accent' : 'neutral'}>{c.type}</Badge>
                            <span className="break-all font-mono text-[var(--text)]">{c.address}</span>
                          </div>
                          <span className="font-mono uppercase text-[var(--text-muted)]">
                            {c.protocol}
                            {c.isMdns ? ' · mDNS' : c.family ? ` · IPv${c.family}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <FixAccordion title={t('privacy.fixLabel')}>
                  <ul className="list-disc space-y-1.5 pl-4">
                    <li>{t('privacy.webrtcFixChrome')}</li>
                    <li>{t('privacy.webrtcFixFirefox')}</li>
                    <li>{t('privacy.webrtcFixVpn')}</li>
                  </ul>
                </FixAccordion>
              </Card>

              {/* 3. Local IP / mDNS card */}
              <Card className="animate-fade-up stagger-3 min-w-0 p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Laptop className="h-5 w-5 text-[var(--badge-accent-text)]" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[var(--text)]">{t('privacy.localIpTitle')}</h2>
                  </div>
                  <StatusGlyph status={report.webrtc.hostStatus} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">
                  {formatHostMessage(report.webrtc)}
                </p>
                <FixAccordion title={t('privacy.fixLabel')}>{t('privacy.localIpFixBody')}</FixAccordion>
              </Card>

              {/* 4. Timezone & Language consistency card */}
              <Card className="animate-fade-up stagger-4 min-w-0 p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-5 w-5 text-[var(--badge-accent-text)]" aria-hidden="true" />
                    <h2 className="text-base font-bold text-[var(--text)]">{t('privacy.tzTitle')}</h2>
                  </div>
                  <StatusGlyph status={report.timezone.status} />
                </div>

                <div className="mt-3 space-y-2 text-sm">
                  <p className="text-[var(--text)]">
                    {t('privacy.tzBrowser')}{' '}
                    <code className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-xs">
                      {formatTimezoneDisplay(
                        report.timezone.browserTimezone,
                        report.timezone.canonicalTimezone,
                      )}
                    </code>
                  </p>
                  <p className="text-[var(--text-muted)]">{formatTimezoneMessage(report.timezone)}</p>
                </div>

                <div className="mt-4 space-y-1 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)]">
                  <div>
                    {t('privacy.langRef')}{' '}
                    <code className="text-[var(--text)]">
                      {report.languages.length > 0 ? report.languages.join(', ') : t('common.unknown')}
                    </code>
                  </div>
                  {report.ipInfo.acceptLanguage && (
                    <div className="break-all">
                      Accept-Language:{' '}
                      <code className="text-[var(--text)]">{report.ipInfo.acceptLanguage}</code>
                    </div>
                  )}
                </div>

                <FixAccordion title={t('privacy.fixLabel')}>{t('privacy.tzFixBody')}</FixAccordion>
              </Card>
            </div>
          </>
        )}

        {/* Privacy statement + DB-IP attribution */}
        <Card className="p-5">
          <div className="flex items-start gap-3 text-sm text-[var(--text-muted)]">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
            <div>
              <p className="text-[var(--text)]">
                <strong>{t('privacy.pledgeTitle')}</strong> {t('privacy.pledgeBody')}
              </p>
              <p className="mt-2 text-xs">
                {t('footer.geoip')}{' '}
                <a
                  href="https://db-ip.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--badge-accent-text)] underline"
                >
                  IP Geolocation by DB-IP
                </a>{' '}
                (DB-IP Lite, CC BY 4.0).
              </p>
              <div className="mt-3">
                <Link
                  to={localePath('/fingerprint')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--badge-accent-text)] hover:underline"
                >
                  <span>{t('privacy.crossFingerprint')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
