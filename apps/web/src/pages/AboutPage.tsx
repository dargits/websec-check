import { Link } from 'react-router';

const SCORING_ROWS = [
  {
    group: 'HTTPS (25 điểm)',
    items:
      'HTTPS + chứng chỉ hợp lệ (10), chuyển hướng HTTP→HTTPS (5), HSTS ≥ 6 tháng (7), HSTS includeSubDomains (3)',
  },
  {
    group: 'Header bảo mật (35 điểm)',
    items:
      'Content-Security-Policy (12), chống Clickjacking XFO/frame-ancestors (7), X-Content-Type-Options: nosniff (5), Referrer-Policy (4), Permissions-Policy (4), COOP (3)',
  },
  {
    group: 'Cookie (15 điểm)',
    items:
      'Cờ Secure (6), cờ HttpOnly cho cookie phiên/đăng nhập (5), thuộc tính SameSite (4). Không có cookie → đủ điểm.',
  },
  {
    group: 'Nội dung (15 điểm)',
    items:
      'Không có nội dung hỗn hợp mixed content (10), số lượng tên miền script bên thứ ba ≤ 3 (5). Thiếu SRI & lỗi console chỉ mang tính thông tin (0 điểm).',
  },
  {
    group: 'Lộ thông tin (10 điểm)',
    items:
      'Header Server không lộ số phiên bản (5), không có X-Powered-By / X-Generator / X-AspNet-Version (5).',
  },
];

export function AboutPage() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Giới thiệu WebSec Check</h1>
        <p className="mt-3 text-slate-700">
          <strong>WebSec Check</strong> là công cụ mã nguồn mở giúp chủ sở hữu website nhanh chóng phát hiện
          các thiếu sót trong cấu hình bảo mật HTTP/TLS, đồng thời giúp người dùng kiểm tra trình duyệt của
          mình có đang rò rỉ địa chỉ IP qua WebRTC hay không.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Phương pháp chấm điểm (Thang 100 điểm)</h2>
        <p className="mt-2 text-sm text-slate-600">
          Thang xếp hạng: <strong>A</strong> (≥ 90), <strong>B</strong> (80–89), <strong>C</strong> (65–79),{' '}
          <strong>D</strong> (50–64), <strong>F</strong> (&lt; 50).
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-2 pr-4 font-semibold">Nhóm</th>
                <th className="py-2 font-semibold">Các tiêu chí kiểm tra</th>
              </tr>
            </thead>
            <tbody>
              {SCORING_ROWS.map((row) => (
                <tr key={row.group} className="border-b border-slate-100 align-top">
                  <td className="whitespace-nowrap py-2.5 pr-4 font-semibold text-slate-900">{row.group}</td>
                  <td className="py-2.5 text-slate-700">{row.items}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-900">Giới hạn &amp; Những gì công cụ KHÔNG làm</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            <li>
              <strong>Chỉ kiểm tra thụ động:</strong> Không tiêm payload, không fuzzing, không quét cổng,
              không dò tìm đường dẫn ẩn, không thử đăng nhập.
            </li>
            <li>
              <strong>Chỉ tải đúng 1 trang:</strong> Không thu thập (crawl) toàn bộ website (ngoài 1 yêu cầu
              kiểm tra chuyển hướng HTTP→HTTPS).
            </li>
            <li>
              <strong>Điểm A không đồng nghĩa bất khả xâm phạm:</strong> Công cụ chỉ kiểm tra lớp cấu hình bảo
              mật trình duyệt/HTTP, không thay thế kiểm thử xâm nhập (pentest) hay rà soát mã nguồn.
            </li>
            <li>
              <strong>Không kiểm tra DNS leak</strong> ở phiên bản hiện tại.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-900">Quyền riêng tư &amp; An toàn</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            <li>Không yêu cầu tài khoản, không dùng cơ sở dữ liệu, không gắn mã theo dõi/analytics.</li>
            <li>Không lưu trữ địa chỉ IP của người truy cập trong nhật ký hay bộ nhớ dài hạn.</li>
            <li>Không bao giờ lưu trữ hay hiển thị giá trị cookie của trang được quét.</li>
            <li>
              Kết quả quét chỉ lưu tạm trong RAM tối đa 24 giờ để chia sẻ liên kết <code>/r/:id</code>.
            </li>
            <li>
              Mọi kết nối ra ngoài của trình duyệt quét đều đi qua proxy kiểm soát SSRF, chặn hoàn toàn mạng
              nội bộ và cloud metadata.
            </li>
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
        <h2 className="text-lg font-bold text-slate-900">Tác giả &amp; Liên hệ</h2>
        <p className="mt-1.5">
          Phát triển bởi <strong>Bàn Hữu Sự</strong> (GitHub:{' '}
          <a
            href="https://github.com/dargits"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-800 underline"
          >
            @dargits
          </a>
          ). Mã nguồn mở theo giấy phép MIT.{' '}
          <Link to="/" className="text-teal-800 underline">
            Bắt đầu quét ngay
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
