/* eslint-disable react-refresh/only-export-components */
import { StrictMode, Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { App } from './App';
import { ToastProvider } from './components/ui/Toast';
import { I18nProvider } from './i18n/context';
import { ThemeProvider } from './lib/theme';
import FingerprintPage from './pages/FingerprintPage';

export { buildHeadMetadata, buildSitemapXml, INDEXABLE_PAGES, SITE_ORIGIN } from './lib/seo-config';

export function render(url: string): string {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <ThemeProvider>
          <I18nProvider>
            <ToastProvider>
              <App
                fingerprintElement={
                  <Suspense fallback={null}>
                    <FingerprintPage />
                  </Suspense>
                }
              />
            </ToastProvider>
          </I18nProvider>
        </ThemeProvider>
      </StaticRouter>
    </StrictMode>,
  );
}
