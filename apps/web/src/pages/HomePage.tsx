import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiRequestError, createScan, validateUrlHint } from '../lib/api';

const EXAMPLES = ['https://example.com', 'https://websec.shyit.id.vn'];

export function HomePage() {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const hint = validateUrlHint(url);
    if (hint) {
      setError(hint);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const created = await createScan(url.trim());
      navigate(`/r/${created.id}`);
    } catch (err: unknown) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
      } else {
        setError('Không thể gửi yêu cầu quét. Vui lòng thử lại sau.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Kiểm tra bảo mật cấu hình website
        </h1>
        <p className="mt-2 max-w-2xl text-slate-700">
          Nhập địa chỉ trang web bất kỳ — máy chủ sẽ mở trang bằng trình duyệt thực (Chromium), kiểm tra
          HTTPS, các header bảo mật, cookie, nội dung hỗn hợp và lộ thông tin, rồi trả về điểm{' '}
          <strong>A–F</strong> kèm hướng dẫn khắc phục dễ hiểu.
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-6">
          <label htmlFor="scan-url" className="block text-sm font-semibold text-slate-800">
            Địa chỉ website (URL)
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              id="scan-url"
              name="url"
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? 'scan-url-error' : 'scan-url-hint'}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-700"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Đang gửi…' : 'Quét ngay'}
            </button>
          </div>

          {error ? (
            <p
              id="scan-url-error"
              role="alert"
              className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
            >
              {error}
            </p>
          ) : (
            <p id="scan-url-hint" className="mt-2 text-xs text-slate-500">
              Chỉ kiểm tra thụ động 1 trang duy nhất — không tấn công, không dò tìm đường dẫn, không lưu giá
              trị cookie.
            </p>
          )}
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span>Thử nhanh:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setUrl(ex);
                setError(null);
              }}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-slate-700 hover:bg-slate-100"
            >
              {ex}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">HTTPS &amp; Header bảo mật</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Kiểm tra chứng chỉ TLS, chuyển hướng HTTP → HTTPS, HSTS, CSP, Clickjacking,
            X-Content-Type-Options, Referrer-Policy, Permissions-Policy và COOP.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">Cookie &amp; Nội dung</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Đánh giá cờ Secure, HttpOnly, SameSite trên cookie (không bao giờ lưu giá trị), phát hiện mixed
            content và script bên thứ ba.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">Kiểm tra quyền riêng tư</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Muốn xem website đang nhìn thấy gì về trình duyệt của bạn (IP, rò rỉ WebRTC, múi giờ)?{' '}
            <Link to="/privacy" className="font-medium text-teal-800 underline">
              Mở công cụ kiểm tra quyền riêng tư
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
