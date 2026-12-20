/**
 * Generates static PNG favicons/app icons and 1200x630 Open Graph images
 * for WebSec Check (VI & EN) using Playwright Chromium.
 *
 * Run with: node scripts/generate-seo-assets.mjs
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'apps', 'web', 'public');
const ogDir = path.join(publicDir, 'og');

const SHIELD_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="100%" height="100%">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#22D3EE"/>
      <stop offset="100%" stop-color="#6366F1"/>
    </linearGradient>
  </defs>
  <path fill="url(#g)" d="M16 2.5 4.5 7.2v8.2c0 7.1 4.9 13.1 11.5 14.6 6.6-1.5 11.5-7.5 11.5-14.6V7.2L16 2.5Z"/>
  <path fill="none" stroke="#0B1020" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" d="m11.2 16.2 3.2 3.2 6.6-6.8"/>
</svg>`;

const OG_CARDS = [
  {
    file: 'home-vi.png',
    lang: 'VI',
    badge: 'Miễn phí · Không cần đăng ký · Không lưu dữ liệu',
    title: 'Website của bạn an toàn đến đâu?',
    subtitle:
      'Quét cấu hình HTTPS, CSP, HSTS, cookie & mixed content trong trình duyệt thực — nhận điểm A–F kèm cấu hình mẫu.',
    pills: ['HTTPS & HSTS', 'Security Headers', 'Cookies', 'Chống SSRF 4 lớp'],
    metric: 'A',
    metricLabel: 'Thang điểm 100',
    url: 'websec.shyit.id.vn/vi',
  },
  {
    file: 'home-en.png',
    lang: 'EN',
    badge: 'Free · No Sign-up · Zero Data Storage',
    title: 'How secure is your website?',
    subtitle:
      'Passive real-browser scan for HTTPS, CSP, HSTS, cookies & mixed content — instant A–F grade with copy-paste fixes.',
    pills: ['HTTPS & HSTS', 'Security Headers', 'Cookies', '4-Layer SSRF Defense'],
    metric: 'A',
    metricLabel: '100-Point Scale',
    url: 'websec.shyit.id.vn/en',
  },
  {
    file: 'privacy-vi.png',
    lang: 'VI',
    badge: 'Chạy cục bộ trên trình duyệt · Không lưu IP',
    title: 'Kiểm tra IP, rò rỉ WebRTC & VPN',
    subtitle:
      'Xem IP công khai, nhà mạng ASN, phát hiện rò rỉ IP thật qua WebRTC và đối chiếu múi giờ trình duyệt.',
    pills: ['IPv4 / IPv6', 'WebRTC STUN', 'mDNS / IP nội bộ', 'Múi giờ'],
    metric: 'OK',
    metricLabel: 'Kiểm tra rò rỉ',
    url: 'websec.shyit.id.vn/vi/privacy',
  },
  {
    file: 'privacy-en.png',
    lang: 'EN',
    badge: 'Client-Side · Zero IP Logging',
    title: 'What Is My IP & WebRTC Leak Test',
    subtitle:
      'Inspect your public IP, ISP/ASN, detect VPN WebRTC leaks, local IP exposure, and timezone consistency.',
    pills: ['IPv4 / IPv6', 'WebRTC STUN', 'mDNS / Local IP', 'Timezone'],
    metric: 'OK',
    metricLabel: 'Leak Verdict',
    url: 'websec.shyit.id.vn/en/privacy',
  },
  {
    file: 'about-vi.png',
    lang: 'VI',
    badge: 'Minh bạch · Mã nguồn mở MIT',
    title: 'Cách chấm điểm bảo mật & chống SSRF',
    subtitle:
      'Giải thích chi tiết thang điểm 100, kiến trúc chống SSRF 4 lớp, sandbox Chromium và cam kết quyền riêng tư.',
    pills: ['5 nhóm tiêu chí', 'Egress Proxy', 'Chromium Sandbox', 'Không lưu log IP'],
    metric: '100',
    metricLabel: 'Điểm tối đa',
    url: 'websec.shyit.id.vn/vi/about',
  },
  {
    file: 'about-en.png',
    lang: 'EN',
    badge: 'Transparent · Open Source MIT',
    title: 'Security Scoring Methodology & SSRF Defense',
    subtitle:
      'How WebSec Check scores HTTPS, headers, cookies, and content — plus our 4-layer SSRF protection architecture.',
    pills: ['5 Scoring Groups', 'Egress Proxy', 'Chromium Sandbox', 'Zero IP Logs'],
    metric: '100',
    metricLabel: 'Max Score',
    url: 'websec.shyit.id.vn/en/about',
  },
  {
    file: 'fingerprint-vi.png',
    lang: 'VI',
    badge: '100% cục bộ · Không gửi dữ liệu về máy chủ',
    title: 'Kiểm tra dấu vân tay trình duyệt',
    subtitle:
      'Xem Canvas 2D, WebGL, Audio, phông chữ, độ nhất quán tín hiệu và các cờ tự động hóa mà website đọc được.',
    pills: ['Canvas 2D', 'WebGL & Audio', 'Phông chữ', 'Độ nhất quán'],
    metric: 'FP',
    metricLabel: 'Báo cáo riêng tư',
    url: 'websec.shyit.id.vn/vi/fingerprint',
  },
  {
    file: 'fingerprint-en.png',
    lang: 'EN',
    badge: '100% Client-Side · Zero Uploads',
    title: 'Browser Fingerprint Privacy Report',
    subtitle:
      'Inspect Canvas 2D, WebGL, Audio, installed fonts, signal consistency, and automation flags without permission.',
    pills: ['Canvas 2D', 'WebGL & Audio', 'Fonts', 'Consistency'],
    metric: 'FP',
    metricLabel: 'Privacy Report',
    url: 'websec.shyit.id.vn/en/fingerprint',
  },
];

function escapeHtml(s) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderIconHtml(size) {
  const pad = Math.round(size * 0.14);
  const radius = Math.round(size * 0.22);
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${size}px; height: ${size}px;
    background: #0B1020;
    display: flex; align-items: center; justify-content: center;
    overflow: hidden;
  }
  .box {
    width: ${size}px; height: ${size}px;
    border-radius: ${radius}px;
    background: radial-gradient(circle at 25% 20%, rgba(34,211,238,0.22), transparent 60%), #0B1020;
    padding: ${pad}px;
    display: flex; align-items: center; justify-content: center;
  }
</style></head>
<body><div class="box">${SHIELD_SVG}</div></body>
</html>`;
}

function renderOgHtml(card) {
  const pillsHtml = card.pills
    .map((p) => `<span class="pill">${escapeHtml(p)}</span>`)
    .join('');
  return `<!doctype html>
<html lang="${card.lang.toLowerCase()}">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Arial, sans-serif;
    background: #0B1020;
    color: #E6E9F5;
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 56px 64px;
  }
  .glow-1 {
    position: absolute; top: -180px; left: -120px; width: 640px; height: 640px;
    background: radial-gradient(circle, rgba(34,211,238,0.22), transparent 65%);
    pointer-events: none;
  }
  .glow-2 {
    position: absolute; bottom: -220px; right: -100px; width: 680px; height: 680px;
    background: radial-gradient(circle, rgba(99,102,241,0.26), transparent 65%);
    pointer-events: none;
  }
  .grid {
    position: absolute; inset: 0;
    background-image: radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px);
    background-size: 28px 28px;
    opacity: 0.45;
    pointer-events: none;
  }
  .top {
    position: relative; z-index: 1;
    display: flex; align-items: center; justify-content: space-between;
  }
  .brand {
    display: flex; align-items: center; gap: 16px;
    font-size: 28px; font-weight: 800; letter-spacing: -0.02em;
  }
  .brand-icon { width: 44px; height: 44px; }
  .badge {
    font-size: 17px; font-weight: 600; color: #22D3EE;
    background: rgba(34,211,238,0.1);
    border: 1px solid rgba(34,211,238,0.28);
    padding: 8px 18px; border-radius: 999px;
  }
  .main {
    position: relative; z-index: 1;
    display: flex; align-items: center; justify-content: space-between; gap: 48px;
    margin-top: 12px;
  }
  .copy { flex: 1; }
  h1 {
    font-size: 54px; line-height: 1.12; font-weight: 800; letter-spacing: -0.025em;
    background: linear-gradient(95deg, #FFFFFF 0%, #E6E9F5 55%, #22D3EE 100%);
    -webkit-background-clip: text; color: transparent;
    margin-bottom: 20px;
  }
  .sub {
    font-size: 23px; line-height: 1.48; color: #9AA3C0;
    max-width: 720px;
  }
  .ring-card {
    width: 248px; height: 248px; flex-shrink: 0;
    border-radius: 28px;
    background: linear-gradient(155deg, rgba(24,33,63,0.92), rgba(17,24,49,0.92));
    border: 1px solid rgba(255,255,255,0.12);
    box-shadow: 0 24px 60px rgba(0,0,0,0.45);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 10px;
  }
  .ring {
    width: 144px; height: 144px; border-radius: 999px;
    border: 8px solid #22C55E;
    box-shadow: 0 0 36px rgba(34,197,94,0.25);
    display: flex; align-items: center; justify-content: center;
    font-size: 58px; font-weight: 800; color: #22C55E;
  }
  .ring-label {
    font-size: 16px; font-weight: 600; color: #9AA3C0;
  }
  .bottom {
    position: relative; z-index: 1;
    display: flex; align-items: center; justify-content: space-between; gap: 24px;
    padding-top: 20px;
    border-top: 1px solid rgba(255,255,255,0.08);
  }
  .pills { display: flex; flex-wrap: wrap; gap: 10px; }
  .pill {
    font-size: 16px; font-weight: 600; color: #E6E9F5;
    background: #18213F; border: 1px solid rgba(255,255,255,0.1);
    padding: 8px 16px; border-radius: 12px;
  }
  .url {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 18px; color: #9AA3C0; white-space: nowrap;
  }
</style>
</head>
<body>
  <div class="glow-1"></div>
  <div class="glow-2"></div>
  <div class="grid"></div>
  <div class="top">
    <div class="brand">
      <div class="brand-icon">${SHIELD_SVG}</div>
      <span>WebSec Check</span>
    </div>
    <div class="badge">${escapeHtml(card.badge)}</div>
  </div>
  <div class="main">
    <div class="copy">
      <h1>${escapeHtml(card.title)}</h1>
      <p class="sub">${escapeHtml(card.subtitle)}</p>
    </div>
    <div class="ring-card">
      <div class="ring">${escapeHtml(card.metric)}</div>
      <div class="ring-label">${escapeHtml(card.metricLabel)}</div>
    </div>
  </div>
  <div class="bottom">
    <div class="pills">${pillsHtml}</div>
    <div class="url">${escapeHtml(card.url)}</div>
  </div>
</body>
</html>`;
}

async function main() {
  await fs.mkdir(ogDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ deviceScaleFactor: 1 });
    const page = await context.newPage();

    const icons = [
      { file: 'apple-touch-icon.png', size: 180 },
      { file: 'icon-192.png', size: 192 },
      { file: 'icon-512.png', size: 512 },
    ];
    for (const icon of icons) {
      await page.setViewportSize({ width: icon.size, height: icon.size });
      await page.setContent(renderIconHtml(icon.size), { waitUntil: 'load' });
      await page.screenshot({ path: path.join(publicDir, icon.file) });
    }

    await page.setViewportSize({ width: 1200, height: 630 });
    for (const card of OG_CARDS) {
      await page.setContent(renderOgHtml(card), { waitUntil: 'load' });
      await page.screenshot({ path: path.join(ogDir, card.file) });
    }

    await context.close();
  } finally {
    await browser.close();
  }
  console.log('Generated 3 PNG icons and 8 OG images (1200x630).');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
