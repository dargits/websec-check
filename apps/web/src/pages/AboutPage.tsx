import { Link } from 'react-router';
import { ArrowDown, ArrowRight, ShieldCheck } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';

const TOC_ITEMS = [
  { id: 'methodology', label: 'Phương pháp đánh giá' },
  { id: 'scoring', label: 'Bảng điểm (100 điểm)' },
  { id: 'ssrf', label: 'Phòng thủ SSRF 4 lớp' },
  { id: 'sandbox', label: 'Sandbox Chromium' },
  { id: 'limits', label: 'Giới hạn & Không làm' },
  { id: 'privacy', label: 'Quyền riêng tư' },
  { id: 'contact', label: 'Tác giả & Liên hệ' },
];

const SCORING_ROWS = [
  {
    group: 'HTTPS',
    points: '25 điểm',
    items:
      'HTTPS + chứng chỉ TLS hợp lệ (10), chuyển hướng HTTP→HTTPS (5), HSTS max-age ≥ 6 tháng (7; ngắn hơn nửa điểm), HSTS includeSubDomains (3).',
  },
  {
    group: 'Header bảo mật',
    points: '35 điểm',
    items:
      'Content-Security-Policy (12; trừ điểm nếu unsafe-inline không nonce/hash, * hoặc unsafe-eval), chống Clickjacking XFO/frame-ancestors (7), X-Content-Type-Options: nosniff (5), Referrer-Policy (4), Permissions-Policy (4), COOP (3).',
  },
  {
    group: 'Cookie',
    points: '15 điểm',
    items:
      'Cờ Secure (6), cờ HttpOnly cho cookie phiên/đăng nhập (5), thuộc tính SameSite hợp lệ (4). Trang không đặt cookie → đủ điểm.',
  },
  {
    group: 'Nội dung',
    points: '15 điểm',
    items:
      'Không có mixed content trên trang HTTPS (10), số tên miền script bên thứ ba ≤ 3 (5; 4–8 được 3; >8 được 0). Thiếu SRI và lỗi console là thông tin (0 điểm).',
  },
  {
    group: 'Lộ thông tin',
    points: '10 điểm',
    items:
      'Header Server không lộ số phiên bản (5), không để lộ X-Powered-By / X-AspNet-Version / X-Generator (5).',
  },
];

const SSRF_LAYERS = [
  {
    step: 'Lớp 1',
    title: 'Chính sách URL & IP thuần',
    desc: 'Chuẩn hóa WHATWG URL, chỉ cho phép http/https và cổng 80/443, mở gói ::ffff:127.0.0.1, chỉ chấp nhận IP unicast công khai, chặn localhost/*.local/*.internal và 169.254.169.254.',
  },
  {
    step: 'Lớp 2',
    title: 'Xác thực toàn bộ bản ghi DNS',
    desc: 'Phân giải tất cả địa chỉ IP của tên miền; nếu bất kỳ địa chỉ nào không phải IP công khai thì từ chối ngay trước khi xếp hàng.',
  },
  {
    step: 'Lớp 3',
    title: 'Egress Proxy cô lập (chống DNS rebinding)',
    desc: 'Mọi lưu lượng Chromium (kể cả redirect, ảnh, fetch, WebSocket) đi qua proxy cục bộ; proxy phân giải DNS đúng 1 lần và mở TCP trực tiếp tới IP đã kiểm duyệt. Giới hạn 150 kết nối / 15 MB.',
  },
  {
    step: 'Lớp 4',
    title: 'Hạ tầng EC2 cô lập',
    desc: 'EC2 tách riêng không gắn IAM Role, bắt buộc IMDSv2 với hop limit = 1, container non-root, read-only filesystem và cap_drop: [ALL].',
  },
];

export function AboutPage() {
  return (
    <div>
      <section className="hero-backdrop border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16">
          <Badge tone="accent" className="mb-3">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tài liệu kỹ thuật &amp; Minh bạch</span>
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
            Giới thiệu WebSec Check
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
            Phương pháp chấm điểm 100 điểm, kiến trúc phòng thủ SSRF 4 lớp, cơ chế sandbox Chromium và cam kết
            quyền riêng tư.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid items-start gap-10 lg:grid-cols-[240px_1fr]">
          {/* Sticky TOC on desktop */}
          <aside className="hidden lg:sticky lg:top-24 lg:block">
            <nav aria-label="Mục lục bài viết" className="surface-card rounded-2xl p-4">
              <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Mục lục
              </div>
              <ul className="space-y-1 text-sm">
                {TOC_ITEMS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="block rounded-lg px-2.5 py-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          {/* Readable article column */}
          <article className="max-w-[72ch] space-y-12">
            <section id="methodology" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">Phương pháp đánh giá</h2>
              <p className="mt-3 leading-relaxed text-[var(--text-muted)]">
                <strong className="text-[var(--text)]">WebSec Check</strong> sử dụng trình duyệt thực
                (Playwright Chromium) để mở đúng 1 trang web bạn yêu cầu, ghi nhận các header phản hồi HTTP,
                chứng chỉ TLS, chuỗi chuyển hướng, thuộc tính cookie, tài nguyên subresource và thẻ{' '}
                <code>&lt;script src&gt;</code>. Mọi hạng mục chấm điểm đều là hàm thuần túy, có bộ kiểm thử
                đơn vị bao phủ toàn bộ ranh giới điểm A–F.
              </p>
            </section>

            <section id="scoring" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">Bảng điểm (Thang 100 điểm)</h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Xếp hạng: <strong className="text-[var(--text)]">A</strong> (≥ 90) ·{' '}
                <strong className="text-[var(--text)]">B</strong> (80–89) ·{' '}
                <strong className="text-[var(--text)]">C</strong> (65–79) ·{' '}
                <strong className="text-[var(--text)]">D</strong> (50–64) ·{' '}
                <strong className="text-[var(--text)]">F</strong> (&lt; 50).
              </p>

              {/* Desktop table */}
              <Card className="mt-4 hidden overflow-hidden md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-2)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="px-4 py-3 font-semibold">Nhóm</th>
                      <th className="px-4 py-3 font-semibold">Điểm</th>
                      <th className="px-4 py-3 font-semibold">Các tiêu chí kiểm tra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SCORING_ROWS.map((row) => (
                      <tr key={row.group} className="border-b border-[var(--border)] align-top last:border-0">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-[var(--text)]">
                          {row.group}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-cyan-400 [data-theme=light]_&:text-cyan-800">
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
                {SCORING_ROWS.map((row) => (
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
              <h2 className="text-2xl font-bold text-[var(--text)]">Phòng thủ SSRF 4 lớp</h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Mọi URL do người dùng nhập đều đi qua 4 lớp bảo vệ nối tiếp nhau để ngăn truy cập mạng nội bộ
                hoặc cloud metadata:
              </p>
              <div className="mt-5 space-y-2">
                {SSRF_LAYERS.map((layer, idx) => (
                  <div key={layer.step}>
                    <Card className="p-4">
                      <div className="flex items-center gap-2.5">
                        <Badge tone="accent">{layer.step}</Badge>
                        <h3 className="text-sm font-bold text-[var(--text)]">{layer.title}</h3>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{layer.desc}</p>
                    </Card>
                    {idx < SSRF_LAYERS.length - 1 && (
                      <div className="flex justify-center py-1 text-[var(--text-muted)]" aria-hidden="true">
                        <ArrowDown className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section id="sandbox" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">Sandbox Chromium trên production</h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                Trình duyệt quét chạy với <code className="text-[var(--text)]">chromiumSandbox: true</code>{' '}
                (không dùng <code>--no-sandbox</code>) trong container chỉ đọc, người dùng không đặc quyền{' '}
                <code>pwuser</code> và <code>cap_drop: [ALL]</code>. Trên Ubuntu 24.04+, hệ thống dùng hồ sơ
                AppArmor riêng (<code>websec-chromium</code>) kết hợp seccomp profile thay vì tắt bảo vệ toàn
                máy chủ.
              </p>
            </section>

            <section id="limits" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">
                Giới hạn &amp; Những gì công cụ KHÔNG làm
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-muted)]">
                <li>
                  <strong className="text-[var(--text)]">Chỉ kiểm tra thụ động:</strong> Không tiêm payload,
                  không fuzzing, không quét cổng, không dò tìm đường dẫn ẩn, không thử đăng nhập.
                </li>
                <li>
                  <strong className="text-[var(--text)]">Chỉ tải đúng 1 trang:</strong> Không thu thập (crawl)
                  toàn bộ website (ngoài 1 yêu cầu kiểm tra chuyển hướng HTTP→HTTPS).
                </li>
                <li>
                  <strong className="text-[var(--text)]">Điểm A không thay thế pentest:</strong> Công cụ chỉ
                  đánh giá cấu hình bảo mật HTTP/TLS phía trình duyệt, không rà soát lỗ hổng nghiệp vụ hay mã
                  nguồn máy chủ.
                </li>
                <li>
                  <strong className="text-[var(--text)]">Chưa kiểm tra DNS leak</strong> trên trang{' '}
                  <code>/privacy</code> (hướng phát triển tương lai).
                </li>
              </ul>
            </section>

            <section id="privacy" className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-[var(--text)]">Quyền riêng tư</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-muted)]">
                <li>Không tài khoản, không cơ sở dữ liệu, không analytics hay cookie theo dõi.</li>
                <li>
                  IP người truy cập bị ẩn khỏi log ứng dụng và tắt hoàn toàn access log cho{' '}
                  <code>/api/ip</code>.
                </li>
                <li>Không lưu hay hiển thị giá trị cookie hoặc nội dung HTML của trang được quét.</li>
                <li>
                  Kết quả quét chỉ lưu tạm trong RAM tối đa 24 giờ cho liên kết chia sẻ <code>/r/:id</code>.
                </li>
              </ul>
            </section>

            <section id="contact" className="scroll-mt-24">
              <Card gradient className="p-6">
                <h2 className="text-lg font-bold text-[var(--text)]">Tác giả &amp; Liên hệ</h2>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Phát triển bởi <strong className="text-[var(--text)]">Bàn Hữu Sự</strong> (GitHub:{' '}
                  <a
                    href="https://github.com/dargits"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 underline [data-theme=light]_&:text-cyan-800"
                  >
                    @dargits
                  </a>
                  ). Mã nguồn mở theo giấy phép MIT.
                </p>
                <div className="mt-4">
                  <Link
                    to="/"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-cyan-400 hover:underline [data-theme=light]_&:text-cyan-800"
                  >
                    <span>Bắt đầu quét website ngay</span>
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
