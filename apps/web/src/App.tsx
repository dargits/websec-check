import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import { Layout } from './components/Layout';
import { Skeleton } from './components/ui/Skeleton';
import { isLocale, readPreferredLocale, resolveRedirectTarget } from './i18n/routing';
import { AboutPage } from './pages/AboutPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ResultPage } from './pages/ResultPage';

const FingerprintPage = lazy(() => import('./pages/FingerprintPage'));

function RouteFallback() {
  return (
    <div className="mx-auto max-w-[1200px] space-y-5 px-4 py-12 sm:px-6">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-44 w-full rounded-2xl" />
    </div>
  );
}

/** Redirects `/` and legacy unprefixed paths to `/:preferred/...` without adding a history entry. */
function LegacyRedirect() {
  const { pathname, search, hash } = useLocation();
  const preferred = readPreferredLocale();
  const target = resolveRedirectTarget(pathname, search, hash, preferred);
  return <Navigate to={target} replace />;
}

/** Ensures `:lang` is strictly `vi` or `en`; otherwise redirects cleanly. */
function LocaleLayoutGuard() {
  const { lang } = useParams<{ lang: string }>();
  if (!isLocale(lang)) {
    return <LegacyRedirect />;
  }
  return <Layout />;
}

export function App({ fingerprintElement }: { fingerprintElement?: ReactNode } = {}) {
  return (
    <Routes>
      <Route path="/" element={<LegacyRedirect />} />
      <Route path=":lang" element={<LocaleLayoutGuard />}>
        <Route index element={<HomePage />} />
        <Route path="r/:id" element={<ResultPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route
          path="fingerprint"
          element={
            fingerprintElement ?? (
              <Suspense fallback={<RouteFallback />}>
                <FingerprintPage />
              </Suspense>
            )
          }
        />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="*" element={<LegacyRedirect />} />
    </Routes>
  );
}
