import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  Clock,
  Cookie,
  EyeOff,
  FileCode2,
  Fingerprint,
  Globe,
  Layers,
  Lock,
  Radio,
  ServerOff,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { HeroMockCard } from '../components/HeroMockCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SectionHeading } from '../components/ui/SectionHeading';
import { useI18n } from '../i18n/context';
import { ApiRequestError, createScan, validateUrlHintKey } from '../lib/api';
import { useReveal } from '../lib/reveal';

const EXAMPLES = ['example.com', 'websec.shyit.id.vn'];
const FEATURE_ICONS = [Lock, ShieldCheck, Cookie, FileCode2, ServerOff];

function RevealBlock({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${visible ? 'reveal-visible' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { t, dict, localePath, localizeError } = useI18n();
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const trustPills = [
    { icon: Globe, label: t('home.trust1') },
    { icon: Shield, label: t('home.trust2') },
    { icon: EyeOff, label: t('home.trust3') },
    { icon: Clock, label: t('home.trust4') },
  ];

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setRetryCountdown((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryCountdown]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const hintKey = validateUrlHintKey(url);
    if (hintKey) {
      setError(t(hintKey));
      return;
    }
    setError(null);
    setRetryCountdown(0);
    setSubmitting(true);
    try {
      const created = await createScan(url.trim());
      navigate(localePath(`/r/${created.id}`));
    } catch (err: unknown) {
      if (err instanceof ApiRequestError) {
        setError(localizeError(err.code, err.message));
        if (err.status === 429 && err.retryAfterSec) {
          setRetryCountdown(err.retryAfterSec);
        }
      } else {
        setError(t('err.REQUEST_FAILED'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const focusScanInput = () => {
    const input = document.getElementById('scan-url');
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
    }
  };

  return (
    <div>
      {/* Hero section */}
      <section className="hero-backdrop border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="min-w-0">
              <div className="animate-fade-up">
                <Badge tone="accent" className="mb-5">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('home.eyebrow')}</span>
                </Badge>
              </div>

              <h1 className="animate-fade-up stagger-1 text-4xl font-extrabold tracking-tight text-[var(--text)] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                {t('home.h1Start')}
                <span className="accent-text">{t('home.h1Highlight')}</span>
              </h1>

              <p className="animate-fade-up stagger-2 mt-4 max-w-xl text-base text-[var(--text-muted)] sm:text-lg">
                {t('home.subtitle')}
              </p>

              <form
                onSubmit={(e) => void handleSubmit(e)}
                noValidate
                className="animate-fade-up stagger-3 mt-7"
              >
                <label htmlFor="scan-url" className="sr-only">
                  {t('home.urlLabel')}
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Globe
                      className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      id="scan-url"
                      name="url"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      enterKeyHint="go"
                      placeholder="https://example.com"
                      value={url}
                      onChange={(e) => {
                        setUrl(e.target.value);
                        if (error) setError(null);
                      }}
                      aria-invalid={error ? 'true' : 'false'}
                      aria-describedby={error ? 'scan-url-error' : 'scan-url-hint'}
                      className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] py-3 pl-11 pr-4 font-mono text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] transition-colors focus:border-cyan-400"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    loading={submitting}
                    disabled={retryCountdown > 0}
                    className="w-full sm:w-auto"
                  >
                    {retryCountdown > 0 ? t('home.retryIn', { sec: retryCountdown }) : t('nav.scanNow')}
                  </Button>
                </div>

                {error ? (
                  <p
                    id="scan-url-error"
                    role="alert"
                    className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-[var(--badge-fail-text)]"
                  >
                    {error}
                    {retryCountdown > 0 ? t('home.retrySuffix', { sec: retryCountdown }) : ''}
                  </p>
                ) : (
                  <div
                    id="scan-url-hint"
                    className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]"
                  >
                    <span>{t('home.tryQuick')}</span>
                    {EXAMPLES.map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => {
                          setUrl(`https://${ex}`);
                          setError(null);
                        }}
                        className="min-h-[32px] cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--text)] transition-colors hover:border-cyan-400/50"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                )}
              </form>

              <div className="animate-fade-up stagger-4 mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
                <Link
                  to={localePath('/privacy')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[var(--badge-accent-text)] hover:underline"
                >
                  <span>{t('home.linkPrivacy')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  <span>{t('home.linkScoring')}</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <HeroMockCard />
          </div>

          {/* Trust strip */}
          <div className="animate-fade-up stagger-4 mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {trustPills.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="surface-card flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[var(--text)]"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10 text-[var(--badge-accent-text)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Numbered feature sections 01–05 */}
      <section id="features" className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-24">
        <SectionHeading
          eyebrow={t('home.featuresEyebrow')}
          title={t('home.featuresTitle')}
          subtitle={t('home.featuresSubtitle')}
          align="center"
        />

        <div className="mt-14 space-y-12 lg:space-y-16">
          {dict.features.map((sec, idx) => {
            const Icon = FEATURE_ICONS[idx] ?? ShieldCheck;
            const reversed = idx % 2 === 1;
            return (
              <RevealBlock key={sec.number}>
                <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
                  <div className={`min-w-0 ${reversed ? 'lg:order-2' : ''}`}>
                    <SectionHeading
                      number={sec.number}
                      eyebrow={sec.eyebrow}
                      title={sec.title}
                      subtitle={sec.description}
                    />
                    <div className="mt-5 flex flex-wrap gap-2">
                      {sec.badges.map((b) => (
                        <Badge key={b} tone="neutral">
                          {b}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <Card className={`min-w-0 p-5 ${reversed ? 'lg:order-1' : ''}`}>
                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
                      <Icon className="h-4 w-4 text-[var(--badge-accent-text)]" aria-hidden="true" />
                      <span>{t('home.snippetHeader')}</span>
                    </div>
                    <pre className="overflow-x-auto rounded-xl bg-[var(--code-bg)] p-4 text-xs leading-relaxed text-slate-100">
                      <code>{sec.snippet}</code>
                    </pre>
                  </Card>
                </div>
              </RevealBlock>
            );
          })}
        </div>
      </section>

      {/* Browser privacy & fingerprint teasers */}
      <section className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
        <RevealBlock>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card gradient className="flex min-w-0 flex-col justify-between p-6 sm:p-8">
              <div>
                <Badge tone="accent" className="mb-3">
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('home.teaserBadge')}</span>
                </Badge>
                <h2 className="text-xl font-bold text-[var(--text)] sm:text-2xl">{t('home.teaserTitle')}</h2>
                <p className="mt-2.5 text-sm text-[var(--text-muted)]">{t('home.teaserBody')}</p>
              </div>
              <div className="mt-6">
                <Link
                  to={localePath('/privacy')}
                  className="accent-gradient inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-950"
                >
                  <span>{t('home.teaserCta')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>

            <Card gradient className="flex min-w-0 flex-col justify-between p-6 sm:p-8">
              <div>
                <Badge tone="accent" className="mb-3">
                  <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('home.fpTeaserBadge')}</span>
                </Badge>
                <h2 className="text-xl font-bold text-[var(--text)] sm:text-2xl">
                  {t('home.fpTeaserTitle')}
                </h2>
                <p className="mt-2.5 text-sm text-[var(--text-muted)]">{t('home.fpTeaserBody')}</p>
              </div>
              <div className="mt-6">
                <Link
                  to={localePath('/fingerprint')}
                  className="accent-gradient inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-950"
                >
                  <span>{t('home.fpTeaserCta')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </div>
        </RevealBlock>
      </section>

      {/* Security of the tool itself */}
      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-24">
        <RevealBlock>
          <SectionHeading
            eyebrow={t('home.secEyebrow')}
            title={t('home.secTitle')}
            subtitle={t('home.secSubtitle')}
          />
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Card className="p-6">
              <Layers className="h-6 w-6 text-[var(--badge-accent-text)]" aria-hidden="true" />
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">{t('home.sec1Title')}</h3>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{t('home.sec1Body')}</p>
            </Card>
            <Card className="p-6">
              <Shield className="h-6 w-6 text-[var(--badge-accent-text)]" aria-hidden="true" />
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">{t('home.sec2Title')}</h3>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{t('home.sec2Body')}</p>
            </Card>
            <Card className="p-6">
              <EyeOff className="h-6 w-6 text-[var(--badge-accent-text)]" aria-hidden="true" />
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">{t('home.sec3Title')}</h3>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{t('home.sec3Body')}</p>
            </Card>
          </div>
          <div className="mt-6">
            <Link
              to={localePath('/about')}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[var(--badge-accent-text)] hover:underline"
            >
              <span>{t('home.secLink')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </RevealBlock>
      </section>

      {/* FAQ Accordion */}
      <section className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:py-16">
        <SectionHeading eyebrow={t('home.faqEyebrow')} title={t('home.faqTitle')} align="center" />
        <div className="mx-auto mt-10 max-w-3xl space-y-3">
          {dict.faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-2)]/50 sm:text-base"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div className="accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                  <div className="accordion-inner">
                    <div className="border-t border-[var(--border)] px-5 py-4 text-sm leading-relaxed text-[var(--text-muted)]">
                      {item.a}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Closing CTA band */}
      <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <RevealBlock>
          <Card gradient className="p-8 text-center sm:p-12">
            <h2 className="text-2xl font-extrabold text-[var(--text)] sm:text-3xl">{t('home.ctaTitle')}</h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm text-[var(--text-muted)] sm:text-base">
              {t('home.ctaBody')}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button size="lg" onClick={focusScanInput}>
                {t('home.ctaPrimary')}
              </Button>
              <Link
                to={localePath('/privacy')}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-6 py-3 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface)]"
              >
                {t('home.ctaSecondary')}
              </Link>
            </div>
          </Card>
        </RevealBlock>
      </section>
    </div>
  );
}
