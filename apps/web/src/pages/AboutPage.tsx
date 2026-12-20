import { Link } from 'react-router';
import { ArrowDown, ArrowRight, ShieldCheck } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { useI18n } from '../i18n/context';

export function AboutPage() {
  const { t, dict, localePath } = useI18n();

  return (
    <div>
      <section className="hero-backdrop border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="animate-fade-up">
            <Badge tone="accent" className="mb-3">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('about.eyebrow')}</span>
            </Badge>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
              {t('about.title')}
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
              {t('about.subtitle')}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid items-start gap-10 lg:grid-cols-[240px_1fr]">
          {/* Sticky TOC on desktop */}
          <aside className="hidden lg:sticky lg:top-24 lg:block">
            <nav aria-label={t('about.tocAria')} className="surface-card rounded-2xl p-4">
              <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('about.tocHeading')}
              </div>
              <ul className="space-y-1 text-sm">
                {dict.toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="block rounded-lg px-2.5 py-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          {/* Readable article column */}
          <article className="min-w-0 max-w-[72ch] space-y-12">
            <section id="methodology" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">{t('about.methodologyTitle')}</h2>
              <p className="mt-3 leading-relaxed text-[var(--text-muted)]">{t('about.methodologyBody')}</p>
            </section>

            <section id="scoring" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">{t('about.scoringTitle')}</h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{t('about.scoringScale')}</p>

              {/* Desktop table */}
              <Card className="mt-4 hidden overflow-hidden md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-2)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="px-4 py-3 font-semibold">{t('about.colGroup')}</th>
                      <th className="px-4 py-3 font-semibold">{t('about.colPoints')}</th>
                      <th className="px-4 py-3 font-semibold">{t('about.colCriteria')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dict.scoringRows.map((row) => (
                      <tr key={row.group} className="border-b border-[var(--border)] align-top last:border-0">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-[var(--text)]">
                          {row.group}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--badge-accent-text)]">
                          {row.points}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-muted)]">{row.items}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Mobile stacked cards */}
              <div className="mt-4 space-y-3 md:hidden">
                {dict.scoringRows.map((row) => (
                  <Card key={row.group} className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--text)]">{row.group}</span>
                      <Badge tone="accent">{row.points}</Badge>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{row.items}</p>
                  </Card>
                ))}
              </div>
            </section>

            <section id="ssrf" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">{t('about.ssrfTitle')}</h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{t('about.ssrfIntro')}</p>
              <div className="mt-5 space-y-2">
                {dict.ssrfLayers.map((layer, idx) => (
                  <div key={layer.step}>
                    <Card className="p-4">
                      <div className="flex items-center gap-2.5">
                        <Badge tone="accent">{layer.step}</Badge>
                        <h3 className="text-sm font-bold text-[var(--text)]">{layer.title}</h3>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{layer.desc}</p>
                    </Card>
                    {idx < dict.ssrfLayers.length - 1 && (
                      <div className="flex justify-center py-1 text-[var(--text-muted)]" aria-hidden="true">
                        <ArrowDown className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section id="sandbox" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">{t('about.sandboxTitle')}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                {t('about.sandboxBody')}
              </p>
            </section>

            <section id="limits" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">{t('about.limitsTitle')}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-muted)]">
                {dict.limits.map((item) => (
                  <li key={item.bold}>
                    <strong className="text-[var(--text)]">{item.bold}</strong>
                    {item.rest}
                  </li>
                ))}
              </ul>
            </section>

            <section id="privacy" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">{t('about.privacyTitle')}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-muted)]">
                {dict.privacyPoints.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </section>

            <section id="fingerprint" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">{t('about.fpTitle')}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{t('about.fpBody')}</p>
            </section>

            <section id="contact" className="scroll-mt-24">
              <Card gradient className="p-6">
                <h2 className="text-lg font-bold text-[var(--text)]">{t('about.contactTitle')}</h2>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  {t('about.contactBody')}{' '}
                  <a
                    href="https://github.com/dargits"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--badge-accent-text)] underline"
                  >
                    github.com/dargits
                  </a>
                </p>
                <div className="mt-4">
                  <Link
                    to={localePath('/')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--badge-accent-text)] hover:underline"
                  >
                    <span>{t('about.contactCta')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
}
