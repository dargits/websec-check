import { useParams } from 'react-router';

export function ResultPage() {
  const { id } = useParams();
  return (
    <section>
      <h1 className="text-3xl font-bold">Kết quả quét</h1>
      <p className="mt-2 text-slate-700">Mã kết quả: {id}</p>
    </section>
  );
}
