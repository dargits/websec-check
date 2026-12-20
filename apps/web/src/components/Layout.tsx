import { NavLink, Outlet } from 'react-router';

const navItems = [
  { to: '/', label: 'Quét website', end: true },
  { to: '/privacy', label: 'Kiểm tra quyền riêng tư', end: false },
  { to: '/about', label: 'Giới thiệu', end: false },
];

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Bỏ qua đến nội dung chính
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 text-lg font-bold text-teal-800">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            WebSec Check
          </NavLink>
          <nav aria-label="Điều hướng chính">
            <ul className="flex flex-wrap gap-1 text-sm">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `rounded-md px-3 py-2 font-medium ${
                        isActive ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white text-sm text-slate-600">
        <div className="mx-auto max-w-5xl px-4 py-4">
          WebSec Check · Dự án mã nguồn mở của Bàn Hữu Sự ·{' '}
          <a
            className="text-teal-800 underline"
            href="https://github.com/dargits/websec-check"
            rel="noopener noreferrer"
            target="_blank"
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
