import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { Skeleton } from './components/ui/Skeleton';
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

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="r/:id" element={<ResultPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route
          path="fingerprint"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FingerprintPage />
            </Suspense>
          }
        />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
