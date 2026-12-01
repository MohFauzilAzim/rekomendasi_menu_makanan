import Link from 'next/link';
import { getSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ringkasan' };

interface TerbaruRow {
  id_rekomendasi: number;
  tanggal: string;
  waktu_makan: string;
  skor_kecocokan: number;
  status: string;
  rating: number | null;
  pengguna: { nama_pengguna: string } | null;
  menu: { nama_menu: string } | null;
}

export default async function DashboardPage() {
  const supabase = getSupabase();

  const [
    { count: jumlahPengguna },
    { count: jumlahMenu },
    { count: jumlahBahan },
    { count: jumlahRekomendasi },
    { data: ratedRows },
    { data: terbaruRaw },
  ] = await Promise.all([
    supabase.from('pengguna').select('*', { count: 'exact', head: true }),
    supabase.from('menu').select('*', { count: 'exact', head: true }),
    supabase.from('bahan').select('*', { count: 'exact', head: true }),
    supabase
      .from('rekomendasi_harian')
      .select('*', { count: 'exact', head: true }),
    supabase.from('rekomendasi_harian').select('rating').not('rating', 'is', null),
    supabase
      .from('rekomendasi_harian')
      .select(
        'id_rekomendasi, tanggal, waktu_makan, skor_kecocokan, status, rating, pengguna(nama_pengguna), menu(nama_menu)'
      )
      .order('tanggal', { ascending: false })
      .order('id_rekomendasi', { ascending: false })
      .limit(10),
  ]);

  let rata: string | null = null;
  if (ratedRows && ratedRows.length > 0) {
    const sum = ratedRows.reduce((acc, r) => acc + (r.rating ?? 0), 0);
    rata = (sum / ratedRows.length).toFixed(1);
  }

  const terbaru = (terbaruRaw ?? []) as unknown as TerbaruRow[];

  return (
    <div className="page">
      <div className="container">
        <div className="page-heading">
          <h1>Ringkasan harian</h1>
        </div>
        <div className="stats">
          <div className="stat">
            <strong>{jumlahPengguna ?? 0}</strong>
            <span>Pengguna terdaftar</span>
          </div>
          <div className="stat">
            <strong>{jumlahMenu ?? 0}</strong>
            <span>Menu tersedia</span>
          </div>
          <div className="stat">
            <strong>{jumlahRekomendasi ?? 0}</strong>
            <span>Rekomendasi dibuat</span>
          </div>
        </div>
        <p className="box">
          Rating rata-rata menu yang sudah dinilai:{' '}
          <strong>{rata ?? '-'} / 5</strong>{' '}
          <span className="tag">{jumlahBahan ?? 0} bahan tercatat</span>
        </p>
        <section className="box">
          <h2>Rekomendasi terbaru</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Pengguna</th>
                  <th>Waktu makan</th>
                  <th>Menu</th>
                  <th>Skor</th>
                  <th>Status</th>
                  <th>Rating</th>
                </tr>
              </thead>
              <tbody>
                {terbaru.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty">
                        Belum ada rekomendasi. Pilih pengguna dan buat menu harian
                        di halaman Rekomendasi.
                      </div>
                    </td>
                  </tr>
                ) : (
                  terbaru.map((r) => (
                    <tr key={r.id_rekomendasi}>
                      <td>{r.tanggal}</td>
                      <td>{r.pengguna?.nama_pengguna ?? '-'}</td>
                      <td>{r.waktu_makan}</td>
                      <td>{r.menu?.nama_menu ?? '-'}</td>
                      <td>{r.skor_kecocokan}</td>
                      <td>
                        <span className={`tag ${r.status}`}>{r.status}</span>
                      </td>
                      <td>{r.rating ?? '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
        <Link className="btn" href="/rekomendasi">
          Buat rekomendasi hari ini
        </Link>
      </div>
    </div>
  );
}
