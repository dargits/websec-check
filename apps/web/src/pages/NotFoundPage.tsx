import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Logo } from '../components/ui/Logo';
import { useI18n } from '../i18n/context';

export function NotFoundPage() {
  const { t, localePath } = useI18n();
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6">
      <Card className="animate-fade-up mx-auto max-w-lg p-10 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--surface-2)]">
          <Logo size={40} />
        </div>
        <p className="mt-5 font-mono text-sm font-semibold text-cyan-400">404</p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--text)]">{t('notFound.title')}</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">{t('notFound.desc')}</p>
        <div className="mt-6">
          <Link
            to={localePath('/')}
            className="accent-gradient inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('common.backHome')}</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
