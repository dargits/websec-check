import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router';
import { Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { stripLocalePrefix } from '../i18n/routing';
import { useRouteSeo } from '../lib/seo';
import { useTheme } from '../lib/theme';
import { BackToTop } from './BackToTop';
import { Button } from './ui/Button';
import { Logo } from './ui/Logo';

function GitHubIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('nav.langAria')}
      className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5 text-xs font-semibold"
    >
      <button
        type="button"
        aria-pressed={locale === 'vi'}
        onClick={() => setLocale('vi')}
        className={`min-h-[34px] min-w-[34px] cursor-pointer rounded-lg px-2 transition-colors ${
          locale === 'vi'
            ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
        }`}
      >
        VI
      </button>
      <button
        type="button"
        aria-pressed={locale === 'en'}
        onClick={() => setLocale('en')}
        className={`min-h-[34px] min-w-[34px] cursor-pointer rounded-lg px-2 transition-colors ${
          locale === 'en'
            ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
        }`}
      >
        EN
      </button>
    </div>
  );
}

export function Layout() {
  const { theme, toggleTheme } = useTheme();
  const { t, localePath } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const navType = useNavigationType();
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useRouteSeo();

  // Scroll to top on new-page navigation; preserve scroll on browser back/forward (POP)
  // and on language switches (`state.preserveScroll`).
  useEffect(() => {
    const state = location.state as { preserveScroll?: boolean } | null;
    if (navType === 'POP' || state?.preserveScroll || location.hash) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.hash, location.pathname, location.state, navType]);

  const navItems = [
    { to: localePath('/'), label: t('nav.scan'), end: true },
    { to: localePath('/privacy'), label: t('nav.privacy'), end: false },
    { to: localePath('/fingerprint'), label: t('nav.fingerprint'), end: false },
    { to: localePath('/about'), label: t('nav.about'), end: false },
  ];

  // Close mobile menu on route change
  const [prevPath, setPrevPath] = useState(location.pathname);
  if (location.pathname !== prevPath) {
    setPrevPath(location.pathname);
    if (menuOpen) setMenuOpen(false);
  }

  // Close on Escape and trap Tab focus inside the open mobile menu
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && menuRef.current) {
        const focusables = menuRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleScanNow = () => {
    setMenuOpen(false);
    if (stripLocalePrefix(location.pathname) === '/') {
      const input = document.getElementById('scan-url');
      if (input) {
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        input.focus();
      }
    } else {
      navigate(localePath('/'));
      window.setTimeout(() => {
        const input = document.getElementById('scan-url');
        input?.focus();
      }, 80);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-[var(--surface)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--text)] focus:shadow-lg"
      >
        {t('nav.skip')}
      </a>

      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
          <NavLink
            to={localePath('/')}
            className="inline-flex min-h-[44px] items-center gap-2.5 text-base font-bold tracking-tight text-[var(--text)]"
          >
            <Logo size={28} />
            <span>WebSec Check</span>
          </NavLink>

          {/* Desktop navigation */}
          <nav aria-label={t('nav.mainAria')} className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--surface-2)] text-[var(--text)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]/60 hover:text-[var(--text)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop actions */}
          <div className="hidden items-center gap-2 md:flex">
            <LanguageSwitcher />
            <a
              href="https://github.com/dargits/websec-check"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('nav.githubAria')}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <GitHubIcon className="h-5 w-5" />
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('nav.themeToLight') : t('nav.themeToDark')}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              {theme === 'dark' ? (
                <Sun className="theme-icon-spin h-5 w-5" aria-hidden="true" />
              ) : (
                <Moon className="theme-icon-spin h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <Button size="sm" onClick={handleScanNow}>
              {t('nav.scanNow')}
            </Button>
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-1 md:hidden">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('nav.themeToLight') : t('nav.themeToDark')}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              {theme === 'dark' ? (
                <Sun className="theme-icon-spin h-5 w-5" aria-hidden="true" />
              ) : (
                <Moon className="theme-icon-spin h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? t('nav.menuClose') : t('nav.menuOpen')}
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile slide-down menu */}
        {menuOpen && (
          <div
            id="mobile-nav"
            ref={menuRef}
            className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 md:hidden"
          >
            <nav aria-label={t('nav.mobileAria')} className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium ${
                      isActive
                        ? 'bg-[var(--surface-2)] text-[var(--text)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <a
                href="https://github.com/dargits/websec-check"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              >
                <GitHubIcon className="h-4 w-4" />
                <span>GitHub</span>
              </a>
              <div className="mt-2 border-t border-[var(--border)] pt-2">
                <Button className="w-full" onClick={handleScanNow}>
                  {t('nav.scanNow')}
                </Button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>

      <BackToTop />

      <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <Link
                to={localePath('/')}
                className="inline-flex items-center gap-2.5 text-base font-bold text-[var(--text)]"
              >
                <Logo size={26} />
                <span>WebSec Check</span>
              </Link>
              <p className="mt-3 max-w-md text-sm text-[var(--text-muted)]">{t('footer.desc')}</p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-xs text-[var(--text-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>{t('footer.privacyPill')}</span>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text)]">
                {t('footer.toolsHeading')}
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to={localePath('/')} className="text-[var(--text-muted)] hover:text-[var(--text)]">
                    {t('nav.scan')}
                  </Link>
                </li>
                <li>
                  <Link
                    to={localePath('/privacy')}
                    className="text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    {t('nav.privacy')}
                  </Link>
                </li>
                <li>
                  <Link
                    to={localePath('/fingerprint')}
                    className="text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    {t('nav.fingerprint')}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text)]">
                {t('footer.docsHeading')}
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    to={localePath('/about')}
                    className="text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    {t('footer.methodology')}
                  </Link>
                </li>
                <li>
                  <a
                    href="https://github.com/dargits/websec-check/blob/main/SECURITY.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    {t('footer.security')}
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/dargits/websec-check"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    {t('footer.github')}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
            <p>{t('footer.copyright')}</p>
            <p>
              {t('footer.geoip')}{' '}
              <a
                href="https://db-ip.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[var(--text)]"
              >
                IP Geolocation by DB-IP
              </a>{' '}
              (CC BY 4.0)
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
