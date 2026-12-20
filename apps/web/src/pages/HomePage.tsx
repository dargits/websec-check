import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  Clock,
  Cookie,
  EyeOff,
  FileCode2,
  Globe,
  Layers,
  Lock,
  Radio,
  ServerOff,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { HeroMockCard } from '../components/HeroMockCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SectionHeading } from '../components/ui/SectionHeading';
import { ApiRequestError, createScan, validateUrlHint } from '../lib/api';

const EXAMPLES = ['example.com', 'websec.shyit.id.vn'];

const TRUST_PILLS = [
  { icon: Globe, label: 'Trình duyệt thật (Playwright)' },
  { icon: Shield, label: 'Chống SSRF 4 lớp' },
  { icon: EyeOff, label: 'Không lưu dữ liệu' },
  { icon: Clock, label: 'Kết quả ~10 giây' },
];

const FEATURE_SECTIONS = [
  {
    number: '01',
    eyebrow: 'Mã hóa đường truyền · 25 điểm',
    title: 'HTTPS, chứng chỉ TLS & HSTS',
    description:
      'Kiểm tra website có dùng HTTPS với chứng chỉ hợp lệ, tự động chuyển hướng từ cổng 80 sang HTTPS và bật Strict-Transport-Security (max-age ≥ 6 tháng, includeSubDomains) để chống hạ cấp kết nối.',
    icon: Lock,
    snippet: `Strict-Transport-Security: max-age=31536000; includeSubDomains\nHTTP/1.1 301 Moved Permanently → https://example.com/`,
    badges: ['TLS hợp lệ', 'HTTP → HTTPS', 'HSTS ≥ 6 tháng', 'includeSubDomains'],
  },
  {
    number: '02',
    eyebrow: 'Phòng thủ trình duyệt · 35 điểm',
    title: 'Header bảo mật cốt lõi',
    description:
      'Phân tích Content-Security-Policy (phát hiện unsafe-inline, unsafe-eval, ký tự *), chống Clickjacking (X-Frame-Options / frame-ancestors), nosniff, Referrer-Policy, Permissions-Policy và COOP.',
    icon: ShieldCheck,
    snippet: `Content-Security-Policy: default-src 'self'; script-src 'self'\nX-Content-Type-Options: nosniff\nX-Frame-Options: DENY`,
    badges: ['CSP chặt chẽ', 'Clickjacking', 'nosniff', 'Referrer', 'Permissions', 'COOP'],
  },
  {
    number: '03',
    eyebrow: 'Bảo vệ phiên đăng nhập · 15 điểm',
    title: 'Thuộc tính Cookie an toàn',
    description:
      'Đánh giá tỷ lệ cookie có cờ Secure, SameSite hợp lệ và cờ HttpOnly trên các cookie phiên/đăng nhập (session, token, jwt…). Giá trị cookie bị loại bỏ ngay lập tức, không bao giờ lưu trữ.',
    icon: Cookie,
    snippet: `Set-Cookie: sid=<ẩn>; Path=/; Secure; HttpOnly; SameSite=Lax`,
    badges: ['Secure', 'HttpOnly (phiên)', 'SameSite=Lax/Strict', 'Không lưu giá trị'],
  },
  {
    number: '04',
    eyebrow: 'Tài nguyên tải về · 15 điểm',
    title: 'Mixed content & script bên thứ ba',
    description:
      'Mở trang bằng Chromium thật để bắt toàn bộ tài nguyên thực tế được tải: phát hiện ảnh/script HTTP trên trang HTTPS, đếm số tên miền script bên thứ ba và gợi ý Subresource Integrity (SRI).',
    icon: FileCode2,
    snippet: `<script src="https://cdn.example.net/app.js"\n        integrity="sha384-..." crossorigin="anonymous"></script>`,
    badges: ['Phát hiện mixed content', 'Kiểm soát bên thứ ba', 'Gợi ý SRI'],
  },
  {
    number: '05',
    eyebrow: 'Giảm bề mặt trinh sát · 10 điểm',
    title: 'Lộ thông tin máy chủ',
    description:
      'Cảnh báo khi header Server để lộ số phiên bản cụ thể (ví dụ Apache/2.4.1, nginx/1.18.0) hoặc các header X-Powered-By, X-AspNet-Version, X-Generator tiết lộ công nghệ phía sau.',
    icon: ServerOff,
    snippet: `# Nginx\nserver_tokens off;\nproxy_hide_header X-Powered-By;`,
    badges: ['Ẩn phiên bản Server', 'Gỡ X-Powered-By', 'Gỡ X-Generator'],
  },
];

const FAQ_ITEMS = [
  {
    q: 'Quét website bằng WebSec Check có hợp pháp và an toàn không?',
    a: 'Có. WebSec Check chỉ mở đúng 1 trang web bằng trình duyệt như người dùng thông thường (kiểm tra thụ động). Công cụ không gửi payload tấn công, không fuzzing, không quét cổng và không dò tìm đường dẫn ẩn.',
  },
  {
    q: 'Công cụ có lưu lại dữ liệu trang web hay địa chỉ IP của tôi không?',
    a: 'Không. WebSec Check không có cơ sở dữ liệu và không gắn analytics. IP khách truy cập bị ẩn khỏi log máy chủ; giá trị cookie không bao giờ được lưu; kết quả quét chỉ lưu tạm trong RAM tối đa 24 giờ để chia sẻ liên kết /r/:id.',
  },
  {
    q: 'Vì sao website của tôi hoạt động bình thường nhưng bị điểm thấp?',
    a: 'Các header bảo mật như CSP, HSTS, X-Content-Type-Options hay thuộc tính cookie thường không được bật mặc định trên máy chủ web. Mỗi hạng mục chưa đạt đều đi kèm giải thích dễ hiểu và đoạn cấu hình sao chép ngay cho Nginx, Apache và Express.',
  },
  {
    q: 'Đạt hạng A có nghĩa là website hoàn toàn miễn nhiễm với tấn công không?',
    a: 'Không. Hạng A cho thấy lớp cấu hình bảo mật HTTP/TLS phía trình duyệt đã rất tốt, nhưng không thay thế việc rà soát lỗ hổng logic, SQL Injection hay kiểm thử xâm nhập (pentest) toàn diện.',
  },
  {
    q: 'Có giới hạn số lượt quét không?',
    a: 'Để đảm bảo tài nguyên công bằng cho mọi người, mỗi địa chỉ IP được quét tối đa 5 lượt/phút và 30 lượt/ngày. Nếu quét lại cùng một URL trong vòng 10 phút, hệ thống trả về ngay kết quả đã lưu đệm.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const t = window.setInterval(() => {
      setRetryCountdown((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [retryCountdown]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const hint = validateUrlHint(url);
    if (hint) {
      setError(hint);
      return;
    }
    setError(null);
    setRetryCountdown(0);
    setSubmitting(true);
    try {
      const created = await createScan(url.trim());
      navigate(`/r/${created.id}`);
    } catch (err: unknown) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
        if (err.status === 429 && err.retryAfterSec) {
          setRetryCountdown(err.retryAfterSec);
        }
      } else {
        setError('Không thể gửi yêu cầu quét. Vui lòng thử lại sau.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const focusScanInput = () => {
    const input = document.getElementById('scan-url');
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
    }
  };

  return (
    <div>
      {/* Hero section */}
      <section className="hero-backdrop border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="min-w-0">
              <Badge tone="accent" className="mb-5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Miễn phí · Không cần đăng ký</span>
              </Badge>

              <h1 className="text-4xl font-extrabold tracking-tight text-[var(--text)] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Website của bạn <span className="accent-text">an toàn đến đâu?</span>
              </h1>

              <p className="mt-4 max-w-xl text-base text-[var(--text-muted)] sm:text-lg">
                Nhập địa chỉ trang web bất kỳ để kiểm tra HTTPS, header bảo mật, cookie và nội dung hỗn hợp
                bằng trình duyệt thực — nhận điểm <strong className="text-[var(--text)]">A–F</strong> cùng cấu
                hình sửa lỗi chỉ trong vài giây.
              </p>

              <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-7">
                <label htmlFor="scan-url" className="sr-only">
                  Địa chỉ website (URL)
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Globe
                      className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      id="scan-url"
                      name="url"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      enterKeyHint="go"
                      placeholder="https://example.com"
                      value={url}
                      onChange={(e) => {
                        setUrl(e.target.value);
                        if (error) setError(null);
                      }}
                      aria-invalid={error ? 'true' : 'false'}
                      aria-describedby={error ? 'scan-url-error' : 'scan-url-hint'}
                      className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] py-3 pl-11 pr-4 font-mono text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-cyan-400"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    loading={submitting}
                    disabled={retryCountdown > 0}
                    className="w-full sm:w-auto"
                  >
                    {retryCountdown > 0 ? `Thử lại sau ${retryCountdown}s` : 'Quét ngay'}
                  </Button>
                </div>

                {error ? (
                  <p
                    id="scan-url-error"
                    role="alert"
                    className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-400 [data-theme=light]_&:text-rose-800"
                  >
                    {error}
                    {retryCountdown > 0 ? ` (Thử lại sau ${retryCountdown} giây)` : ''}
                  </p>
                ) : (
                  <div
                    id="scan-url-hint"
                    className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]"
                  >
                    <span>Thử nhanh:</span>
                    {EXAMPLES.map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => {
                          setUrl(`https://${ex}`);
                          setError(null);
                        }}
                        className="min-h-[32px] cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--text)] hover:border-cyan-400/50"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                )}
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
                <Link
                  to="/privacy"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-cyan-400 hover:underline [data-theme=light]_&:text-cyan-800"
                >
                  <span>Kiểm tra trình duyệt của tôi</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  <span>Xem cách chấm điểm</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <HeroMockCard />
          </div>

          {/* Trust strip */}
          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_PILLS.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="surface-card flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[var(--text)]"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400 [data-theme=light]_&:text-cyan-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Numbered feature sections 01–05 */}
      <section id="features" className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-24">
        <SectionHeading
          eyebrow="5 nhóm tiêu chí · 100 điểm"
          title="Mọi thứ được kiểm tra trong một lượt quét"
          subtitle="Thu thập dữ liệu thụ động qua Chromium thật — chỉ ra chính xác vấn đề và cách sửa cho từng máy chủ."
          align="center"
        />

        <div className="mt-14 space-y-12 lg:space-y-16">
          {FEATURE_SECTIONS.map((sec, idx) => {
            const Icon = sec.icon;
            const reversed = idx % 2 === 1;
            return (
              <div key={sec.number} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
                <div className={`min-w-0 ${reversed ? 'lg:order-2' : ''}`}>
                  <SectionHeading
                    number={sec.number}
                    eyebrow={sec.eyebrow}
                    title={sec.title}
                    subtitle={sec.description}
                  />
                  <div className="mt-5 flex flex-wrap gap-2">
                    {sec.badges.map((b) => (
                      <Badge key={b} tone="neutral">
                        {b}
                      </Badge>
                    ))}
                  </div>
                </div>

                <Card className={`min-w-0 p-5 ${reversed ? 'lg:order-1' : ''}`}>
                  <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
                    <Icon className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                    <span>Ví dụ cấu hình chuẩn</span>
                  </div>
                  <pre className="overflow-x-auto rounded-xl bg-[var(--code-bg)] p-4 text-xs leading-relaxed text-slate-100">
                    <code>{sec.snippet}</code>
                  </pre>
                </Card>
              </div>
            );
          })}
        </div>
      </section>

      {/* Browser privacy teaser */}
      <section className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
        <Card gradient className="p-6 sm:p-10">
          <div className="grid items-center gap-6 lg:grid-cols-[1fr_auto]">
            <div>
              <Badge tone="accent" className="mb-3">
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Công cụ thứ 2 · Chạy ngay trên trình duyệt</span>
              </Badge>
              <h2 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">
                VPN của bạn có đang bị rò rỉ IP qua WebRTC?
              </h2>
              <p className="mt-2.5 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
                Kiểm tra ngay IP công khai, nhà mạng (ASN), rò rỉ WebRTC (ICE/STUN), ẩn danh mDNS và độ khớp
                múi giờ so với quốc gia IP. Kết quả WebRTC tính toán hoàn toàn trên máy bạn và không gửi về
                máy chủ.
              </p>
            </div>
            <Link
              to="/privacy"
              className="accent-gradient inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-slate-950 hover:opacity-95"
            >
              <span>Kiểm tra trình duyệt</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </section>

      {/* Security of the tool itself */}
      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-24">
        <SectionHeading
          eyebrow="Kiến trúc minh bạch"
          title="Bảo mật của chính WebSec Check"
          subtitle="Công cụ tự đạt hạng A (100/100) trên chính bộ quét của mình và được thiết kế phòng thủ nhiều lớp."
        />
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <Card className="p-6">
            <Layers className="h-6 w-6 text-cyan-400" aria-hidden="true" />
            <h3 className="mt-4 text-base font-bold text-[var(--text)]">Chống SSRF 4 lớp</h3>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Kiểm duyệt URL/IP, xác thực DNS, Egress Proxy kết nối thẳng IP công khai (chống DNS rebinding)
              và EC2 không gắn IAM Role, IMDSv2 hop limit 1.
            </p>
          </Card>
          <Card className="p-6">
            <Shield className="h-6 w-6 text-cyan-400" aria-hidden="true" />
            <h3 className="mt-4 text-base font-bold text-[var(--text)]">Chromium OS Sandbox</h3>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Mỗi lượt quét chạy trong một BrowserContext cô lập với Chromium sandbox bật thật (AppArmor +
              seccomp), container chỉ đọc và bỏ toàn bộ Linux capabilities.
            </p>
          </Card>
          <Card className="p-6">
            <EyeOff className="h-6 w-6 text-cyan-400" aria-hidden="true" />
            <h3 className="mt-4 text-base font-bold text-[var(--text)]">Không lưu dữ liệu nhạy cảm</h3>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Không cơ sở dữ liệu, không log IP người dùng, không lưu giá trị cookie hay nội dung HTML của
              trang được quét.
            </p>
          </Card>
        </div>
        <div className="mt-6">
          <Link
            to="/about"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-cyan-400 hover:underline [data-theme=light]_&:text-cyan-800"
          >
            <span>Đọc chi tiết phương pháp &amp; kiến trúc bảo mật</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:py-16">
        <SectionHeading eyebrow="Câu hỏi thường gặp" title="Giải đáp nhanh trước khi quét" align="center" />
        <div className="mx-auto mt-10 max-w-3xl space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]/50 sm:text-base"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[var(--text-muted)] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[var(--border)] px-5 py-4 text-sm leading-relaxed text-[var(--text-muted)]">
                    {item.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Closing CTA band */}
      <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <Card gradient className="p-8 text-center sm:p-12">
          <h2 className="text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
            Quét website của bạn ngay
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-[var(--text-muted)] sm:text-base">
            Phát hiện lỗ hổng cấu hình trong 10 giây — nhận hướng dẫn sửa lỗi sẵn sàng dán vào Nginx, Apache
            hoặc Express.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={focusScanInput}>
              Bắt đầu quét miễn phí
            </Button>
            <Link
              to="/privacy"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-6 py-3 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface)]"
            >
              Kiểm tra quyền riêng tư
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
