import { enStructured } from '../i18n/en';
import type { Locale } from '../i18n/routing';
import { viStructured } from '../i18n/vi';

export const SITE_ORIGIN = 'https://websec.shyit.id.vn';

export type PageKey = 'home' | 'privacy' | 'about' | 'fingerprint' | 'result' | 'notFound';

export const INDEXABLE_PAGES: readonly { key: 'home' | 'privacy' | 'about' | 'fingerprint'; path: string }[] =
  [
    { key: 'home', path: '' },
    { key: 'privacy', path: '/privacy' },
    { key: 'about', path: '/about' },
    { key: 'fingerprint', path: '/fingerprint' },
  ];

export interface SeoEntry {
  /** Unique, <= 60 chars */
  title: string;
  /** Unique, 140–160 chars */
  description: string;
  ogTitle: string;
  ogDescription: string;
  /** Relative path under /og/ */
  ogImage: string;
  ogImageAlt: string;
  robots: 'index, follow' | 'noindex, nofollow';
}

export const SEO_CONFIG: Record<Locale, Record<PageKey, SeoEntry>> = {
  vi: {
    home: {
      title: 'Kiểm tra bảo mật website miễn phí | WebSec Check',
      description:
        'Kiểm tra bảo mật website thụ động: đánh giá HTTPS, CSP, HSTS, security header, cookie và mixed content bằng trình duyệt thực — nhận điểm A–F và cách sửa.',
      ogTitle: 'Kiểm tra bảo mật website miễn phí | WebSec Check',
      ogDescription:
        'Quét cấu hình HTTPS, CSP, HSTS, cookie và mixed content trong 10 giây — chấm điểm A–F kèm đoạn cấu hình Nginx, Apache, Express.',
      ogImage: '/og/home-vi.png',
      ogImageAlt: 'WebSec Check — Công cụ kiểm tra bảo mật website thụ động A–F',
      robots: 'index, follow',
    },
    privacy: {
      title: 'Kiểm tra IP, rò rỉ WebRTC & VPN | WebSec Check',
      description:
        'Kiểm tra IP công khai, nhà mạng ASN, phát hiện rò rỉ WebRTC khi dùng VPN và đối chiếu múi giờ trình duyệt — chạy cục bộ, không lưu địa chỉ IP của bạn.',
      ogTitle: 'Kiểm tra IP, rò rỉ WebRTC & VPN | WebSec Check',
      ogDescription:
        'Phát hiện rò rỉ IP thật qua WebRTC khi dùng VPN/proxy và kiểm tra độ khớp múi giờ — 100% không lưu IP.',
      ogImage: '/og/privacy-vi.png',
      ogImageAlt: 'WebSec Check — Kiểm tra IP công khai và rò rỉ WebRTC',
      robots: 'index, follow',
    },
    about: {
      title: 'Cách chấm điểm bảo mật & chống SSRF | WebSec Check',
      description:
        'Tìm hiểu cách chấm điểm bảo mật website thang 100, kiến trúc chống SSRF 4 lớp, sandbox Chromium, phương pháp dấu vân tay và cam kết không lưu dữ liệu.',
      ogTitle: 'Cách chấm điểm bảo mật & chống SSRF | WebSec Check',
      ogDescription:
        'Tài liệu minh bạch về thang điểm 100, phòng thủ SSRF 4 lớp và quyền riêng tư của WebSec Check.',
      ogImage: '/og/about-vi.png',
      ogImageAlt: 'WebSec Check — Phương pháp chấm điểm và kiến trúc bảo mật',
      robots: 'index, follow',
    },
    fingerprint: {
      title: 'Kiểm tra dấu vân tay trình duyệt | WebSec Check',
      description:
        'Kiểm tra dấu vân tay trình duyệt ngay trên máy bạn: xem Canvas 2D, WebGL, Audio, phông chữ, độ nhất quán và tín hiệu tự động hóa — không gửi về máy chủ.',
      ogTitle: 'Kiểm tra dấu vân tay trình duyệt | WebSec Check',
      ogDescription:
        'Xem mọi website có thể đọc được gì về trình duyệt của bạn mà không cần xin phép — chạy 100% cục bộ.',
      ogImage: '/og/fingerprint-vi.png',
      ogImageAlt: 'WebSec Check — Báo cáo dấu vân tay trình duyệt',
      robots: 'index, follow',
    },
    result: {
      title: 'Kết quả quét bảo mật website | WebSec Check',
      description:
        'Báo cáo chi tiết điểm bảo mật website A–F gồm HTTPS, header bảo mật, cookie, mixed content và hướng dẫn khắc phục cho Nginx, Apache và Express.',
      ogTitle: 'Kết quả quét bảo mật website | WebSec Check',
      ogDescription: 'Báo cáo điểm bảo mật website A–F với giải thích dễ hiểu và hướng dẫn sửa cấu hình.',
      ogImage: '/og/home-vi.png',
      ogImageAlt: 'WebSec Check — Báo cáo kết quả quét bảo mật',
      robots: 'noindex, nofollow',
    },
    notFound: {
      title: 'Không tìm thấy trang (404) | WebSec Check',
      description:
        'Đường dẫn bạn truy cập không tồn tại hoặc kết quả quét bảo mật đã hết hạn sau 24 giờ lưu tạm trong bộ nhớ. Quay lại trang chủ để bắt đầu lượt quét mới.',
      ogTitle: 'Không tìm thấy trang | WebSec Check',
      ogDescription: 'Đường dẫn không tồn tại hoặc kết quả quét đã hết hạn.',
      ogImage: '/og/home-vi.png',
      ogImageAlt: 'WebSec Check — Không tìm thấy trang',
      robots: 'noindex, nofollow',
    },
  },
  en: {
    home: {
      title: 'Free Website Security Checker | WebSec Check',
      description:
        'Free passive website security checker and security headers scanner: test HTTPS, CSP, HSTS, cookies, and mixed content in a real browser with A–F grades.',
      ogTitle: 'Free Website Security Checker | WebSec Check',
      ogDescription:
        'Scan HTTPS, CSP, HSTS, cookies, and mixed content in a real browser — get A–F grades and copy-paste server fixes.',
      ogImage: '/og/home-en.png',
      ogImageAlt: 'WebSec Check — Passive website security scanner',
      robots: 'index, follow',
    },
    privacy: {
      title: 'What Is My IP & WebRTC Leak Test | WebSec Check',
      description:
        'Check what is my IP, ISP/ASN, run a client-side WebRTC leak test and VPN leak test, and verify browser timezone consistency — zero IP logging or storage.',
      ogTitle: 'What Is My IP & WebRTC Leak Test | WebSec Check',
      ogDescription:
        'Instant WebRTC & VPN leak test plus public IP and timezone consistency check — computed locally with zero IP logging.',
      ogImage: '/og/privacy-en.png',
      ogImageAlt: 'WebSec Check — Public IP and WebRTC leak test',
      robots: 'index, follow',
    },
    about: {
      title: 'Website Security Scoring Methodology | WebSec Check',
      description:
        'Read our transparent website security scoring methodology (100-point scale), 4-layer SSRF defense, Chromium sandbox hardening, and zero-storage privacy.',
      ogTitle: 'Website Security Scoring Methodology | WebSec Check',
      ogDescription:
        'How WebSec Check scores HTTPS, headers, cookies, and content — plus our 4-layer SSRF defense architecture.',
      ogImage: '/og/about-en.png',
      ogImageAlt: 'WebSec Check — Scoring methodology and security architecture',
      robots: 'index, follow',
    },
    fingerprint: {
      title: 'Browser Fingerprint Test | WebSec Check',
      description:
        'Run a private browser fingerprint test locally: inspect Canvas 2D, WebGL, Audio, installed fonts, signal consistency, and automation flags with zero uploads.',
      ogTitle: 'Browser Fingerprint Test | WebSec Check',
      ogDescription:
        'See what any website can learn about your browser without permission — 100% client-side privacy report.',
      ogImage: '/og/fingerprint-en.png',
      ogImageAlt: 'WebSec Check — Browser fingerprint report',
      robots: 'index, follow',
    },
    result: {
      title: 'Website Security Scan Report | WebSec Check',
      description:
        'Detailed A–F website security report covering HTTPS, security headers, cookies, mixed content, and copy-paste fixes for Nginx, Apache, and Express servers.',
      ogTitle: 'Website Security Scan Report | WebSec Check',
      ogDescription:
        'Detailed A–F website security report with plain-language explanations and server fixes.',
      ogImage: '/og/home-en.png',
      ogImageAlt: 'WebSec Check — Security scan report',
      robots: 'noindex, nofollow',
    },
    notFound: {
      title: 'Page Not Found (404) | WebSec Check',
      description:
        'The page you requested does not exist or the temporary scan report has expired after 24 hours in memory. Return to the home page to start a fresh scan.',
      ogTitle: 'Page Not Found | WebSec Check',
      ogDescription: 'The requested page does not exist or the scan report has expired.',
      ogImage: '/og/home-en.png',
      ogImageAlt: 'WebSec Check — Page not found',
      robots: 'noindex, nofollow',
    },
  },
};

export function pageKeyFromStrippedPath(strippedPath: string): PageKey {
  const clean = strippedPath.replace(/\/+$/, '') || '/';
  if (clean === '/') return 'home';
  if (clean === '/privacy') return 'privacy';
  if (clean === '/about') return 'about';
  if (clean === '/fingerprint') return 'fingerprint';
  if (clean.startsWith('/r/')) return 'result';
  return 'notFound';
}

export interface HeadMetadata {
  htmlLang: Locale;
  pageKey: PageKey;
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  canonical: string;
  alternates: { hreflang: 'vi' | 'en' | 'x-default'; href: string }[];
  ogLocale: 'vi_VN' | 'en_US';
  ogLocaleAlternate: 'vi_VN' | 'en_US';
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  ogUrl: string;
  jsonLd: Record<string, unknown>[];
}

export function buildJsonLd(
  pageKey: PageKey,
  locale: Locale,
  origin = SITE_ORIGIN,
): Record<string, unknown>[] {
  const entry = SEO_CONFIG[locale][pageKey];
  const author = {
    '@type': 'Person',
    name: 'Bàn Hữu Sự',
    url: 'https://github.com/dargits',
  };

  if (pageKey === 'home') {
    const faqs = locale === 'vi' ? viStructured.faqs : enStructured.faqs;
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'WebSec Check',
        url: `${origin}/${locale}`,
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Any',
        inLanguage: locale,
        description: entry.description,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        author,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ];
  }

  if (pageKey === 'privacy' || pageKey === 'about' || pageKey === 'fingerprint') {
    const homeName = locale === 'vi' ? 'Trang chủ' : 'Home';
    const names: Record<'privacy' | 'about' | 'fingerprint', Record<Locale, string>> = {
      privacy: { vi: 'Kiểm tra trình duyệt', en: 'Browser Privacy' },
      about: { vi: 'Phương pháp', en: 'Methodology' },
      fingerprint: { vi: 'Dấu vân tay trình duyệt', en: 'Browser Fingerprint' },
    };
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: homeName, item: `${origin}/${locale}` },
          {
            '@type': 'ListItem',
            position: 2,
            name: names[pageKey][locale],
            item: `${origin}/${locale}/${pageKey}`,
          },
        ],
      },
      {
        '@context': 'https://schema.org',
        ...author,
      },
    ];
  }

  return [];
}

export function buildHeadMetadata(strippedPath: string, locale: Locale, origin = SITE_ORIGIN): HeadMetadata {
  const clean = strippedPath.replace(/\/+$/, '') || '/';
  const suffix = clean === '/' ? '' : clean;
  const pageKey = pageKeyFromStrippedPath(clean);
  const entry = SEO_CONFIG[locale][pageKey];
  const canonical = `${origin}/${locale}${suffix}`;
  const isIndexable = entry.robots === 'index, follow';

  return {
    htmlLang: locale,
    pageKey,
    title: entry.title,
    description: entry.description,
    robots: entry.robots,
    canonical,
    alternates: isIndexable
      ? [
          { hreflang: 'vi', href: `${origin}/vi${suffix}` },
          { hreflang: 'en', href: `${origin}/en${suffix}` },
          { hreflang: 'x-default', href: `${origin}/` },
        ]
      : [],
    ogLocale: locale === 'vi' ? 'vi_VN' : 'en_US',
    ogLocaleAlternate: locale === 'vi' ? 'en_US' : 'vi_VN',
    ogTitle: entry.ogTitle,
    ogDescription: entry.ogDescription,
    ogImage: `${origin}${entry.ogImage}`,
    ogImageAlt: entry.ogImageAlt,
    ogUrl: canonical,
    jsonLd: buildJsonLd(pageKey, locale, origin),
  };
}

export function buildSitemapXml(
  origin = SITE_ORIGIN,
  lastmod = new Date().toISOString().slice(0, 10),
): string {
  const urls: string[] = [];
  for (const route of INDEXABLE_PAGES) {
    for (const locale of ['vi', 'en'] as const) {
      const loc = `${origin}/${locale}${route.path}`;
      urls.push(
        `  <url>\n` +
          `    <loc>${loc}</loc>\n` +
          `    <lastmod>${lastmod}</lastmod>\n` +
          `    <xhtml:link rel="alternate" hreflang="vi" href="${origin}/vi${route.path}" />\n` +
          `    <xhtml:link rel="alternate" hreflang="en" href="${origin}/en${route.path}" />\n` +
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}/" />\n` +
          `  </url>`,
      );
    }
  }
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset\n` +
    `  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
    `  xmlns:xhtml="http://www.w3.org/1999/xhtml"\n` +
    `>\n` +
    `${urls.join('\n')}\n` +
    `</urlset>\n`
  );
}
