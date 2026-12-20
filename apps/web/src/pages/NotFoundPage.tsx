import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section>
      <h1 className="text-3xl font-bold">Không tìm thấy trang</h1>
      <p className="mt-2 text-slate-700">
        Trang bạn tìm không tồn tại.{' '}
        <Link to="/" className="text-teal-800 underline">
          Về trang chủ
        </Link>
      </p>
    </section>
  );
}
