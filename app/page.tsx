import Link from 'next/link';
import { formatRupiah, getSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Beranda' };

const WAKTU_LIST = ['Sarapan', 'Makan Siang', 'Makan Malam', 'Camilan'] as const;
const IKON: Record<(typeof WAKTU_LIST)[number], string> = {
  Sarapan: '🥣',
  'Makan Siang': '🍛',
  'Makan Malam': '🥦',
  Camilan: '🍌',
};

interface MenuRow {
  id_menu: number;
  nama_menu: string;
  kalori: number;
  harga_estimasi: number;
  kategori_menu: { nama_kategori: string } | null;
}

interface RatedRow {
  rating: number | null;
  menu: {
    id_menu: number;
    nama_menu: string;
    kalori: number;
    harga_estimasi: number;
  } | null;
}

export default async function HomePage() {
  const supabase = getSupabase();

  const [{ data: menusRaw }, { count: jumlahPengguna }, { data: ratedRaw }] =
    await Promise.all([
      supabase
        .from('menu')
        .select('id_menu, nama_menu, kalori, harga_estimasi, kategori_menu(nama_kategori)')
        .order('id_menu', { ascending: true }),
      supabase.from('pengguna').select('*', { count: 'exact', head: true }),
      supabase
        .from('rekomendasi_harian')
        .select('rating, menu(id_menu, nama_menu, kalori, harga_estimasi)')
        .not('rating', 'is', null),
    ]);

  const menus = (menusRaw ?? []) as unknown as MenuRow[];
  const rated = (ratedRaw ?? []) as unknown as RatedRow[];
  const jumlahMenu = menus.length;

  let rata: string | null = null;
  if (rated.length > 0) {
    const sum = rated.reduce((acc, r) => acc + (r.rating ?? 0), 0);
    rata = (sum / rated.length).toFixed(1);
  }

  const contoh: Partial<Record<(typeof WAKTU_LIST)[number], MenuRow>> = {};
  for (const waktu of WAKTU_LIST) {
    const found = menus.find((m) => m.kategori_menu?.nama_kategori === waktu);
    if (found) contoh[waktu] = found;
  }

  const ratingMap = new Map<
    number,
    { nama_menu: string; kalori: number; harga_estimasi: number; total: number; count: number }
  >();
  for (const r of rated) {
    if (!r.menu || r.rating == null) continue;
    const prev = ratingMap.get(r.menu.id_menu);
    if (prev) {
      prev.total += r.rating;
      prev.count += 1;
    } else {
      ratingMap.set(r.menu.id_menu, {
        nama_menu: r.menu.nama_menu,
        kalori: r.menu.kalori,
        harga_estimasi: r.menu.harga_estimasi,
        total: r.rating,
        count: 1,
      });
    }
  }

  const populer =
    ratingMap.size > 0
      ? Array.from(ratingMap.values())
          .map((item) => ({
            nama_menu: item.nama_menu,
            kalori: item.kalori,
            harga_estimasi: item.harga_estimasi,
            rating: Number((item.total / item.count).toFixed(1)),
            jumlah: item.count,
          }))
          .sort(
            (a, b) =>
              b.rating - a.rating ||
              b.jumlah - a.jumlah ||
              a.nama_menu.localeCompare(b.nama_menu)
          )
          .slice(0, 6)
      : [...menus]
          .sort((a, b) => a.harga_estimasi - b.harga_estimasi)
          .slice(0, 6)
          .map((m) => ({
            nama_menu: m.nama_menu,
            kalori: m.kalori,
            harga_estimasi: m.harga_estimasi,
            rating: null as number | null,
            jumlah: 0,
          }));

  const hasContoh = Object.keys(contoh).length > 0;

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">Pola makan jadi lebih mudah</span>
            <h1 id="hero-title">Menu sehat, sesuai kebutuhanmu.</h1>
            <p className="hero-lead">
              Rencanakan sarapan sampai camilan dengan kalori, budget, dan
              pantangan yang tepat—tanpa bingung memilih setiap hari.
            </p>
            <div className="hero-actions">
              <Link className="btn" href="/rekomendasi">
                Mulai buat rekomendasi
              </Link>
              <Link className="btn btn-secondary" href="/menu">
                Lihat menu
              </Link>
            </div>
          </div>
          <div className="hero-plate" aria-label="Contoh piring menu sehari">
            <div className="plate">
              {WAKTU_LIST.map((waktu) => {
                const nama = contoh[waktu]?.nama_menu ?? 'Belum ada menu';
                return (
                  <div className="plate-item" key={waktu}>
                    <span className="plate-icon" aria-hidden="true">
                      {IKON[waktu]}
                    </span>
                    <strong>{nama}</strong>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="section section-cream" aria-labelledby="cara-title">
        <div className="container">
          <div className="section-heading">
            <div>
              <h2 id="cara-title">Tiga langkah sampai menu hari ini</h2>
              <p>Singkat, praktis, dan disesuaikan dengan profilmu.</p>
            </div>
          </div>
          <div className="steps">
            <article className="step">
              <span className="step-number">1</span>
              <h3>Isi profil</h3>
              <p>Masukkan berat, tinggi, aktivitas, dan kebutuhan kalori harian.</p>
            </article>
            <article className="step">
              <span className="step-number">2</span>
              <h3>Tandai pantangan</h3>
              <p>Pilih bahan yang dihindari agar tidak masuk dalam rekomendasi.</p>
            </article>
            <article className="step">
              <span className="step-number">3</span>
              <h3>Dapatkan menu harian</h3>
              <p>Buat sarapan, siang, malam, dan camilan dalam satu langkah.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="contoh-title">
        <div className="container">
          <div className="section-heading">
            <div>
              <h2 id="contoh-title">Contoh menu sehari</h2>
              <p>Diambil langsung dari pilihan menu yang tersedia.</p>
            </div>
            <Link className="btn btn-secondary" href="/menu">
              Jelajahi semua menu
            </Link>
          </div>
          {hasContoh ? (
            <div className="menu-grid">
              {WAKTU_LIST.map((waktu) => {
                const item = contoh[waktu];
                if (!item) return null;
                return (
                  <article className="menu-card" key={waktu}>
                    <span className="menu-time">{waktu}</span>
                    <h3>{item.nama_menu}</h3>
                    <div className="meta">
                      <span>{item.kalori} kkal</span>
                      <span>{formatRupiah(item.harga_estimasi)}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="box empty">
              Belum ada menu. Tambahkan menu terlebih dahulu di halaman Menu agar
              contoh bisa tampil.
            </div>
          )}
        </div>
      </section>

      <section className="section section-cream" aria-label="Statistik Menu Harian">
        <div className="container">
          <div className="stats">
            <div className="stat">
              <strong>{jumlahMenu}</strong>
              <span>Menu sehat</span>
            </div>
            <div className="stat">
              <strong>{jumlahPengguna ?? 0}</strong>
              <span>Pengguna aktif</span>
            </div>
            <div className="stat">
              <strong>{rata ?? '-'}</strong>
              <span>Rata-rata rating</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="popular-title">
        <div className="container">
          <div className="section-heading">
            <div>
              <h2 id="popular-title">Menu paling disukai</h2>
              <p>
                {rata
                  ? 'Urutan berdasarkan rating pengguna yang telah dinilai.'
                  : 'Urutan sementara berdasarkan harga terjangkau.'}
              </p>
            </div>
          </div>
          {populer.length > 0 ? (
            <div className="popular-grid">
              {populer.map((menu, i) => (
                <article className="popular-item" key={`${menu.nama_menu}-${i}`}>
                  <span className="rank">{i + 1}</span>
                  <div>
                    <h3>{menu.nama_menu}</h3>
                    <small>
                      {menu.kalori} kkal · {formatRupiah(menu.harga_estimasi)}
                    </small>
                  </div>
                  <span className="rating">
                    {menu.rating ? `★ ${menu.rating}` : 'Baru'}
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <div className="box empty">
              Belum ada data menu populer. Tambahkan menu dan berikan rating pada
              rekomendasi.
            </div>
          )}
        </div>
      </section>

      <section className="section section-cream" aria-labelledby="faq-title">
        <div className="container faq">
          <div>
            <span className="eyebrow">Pertanyaan umum</span>
            <h2 id="faq-title">Yang sering ditanyakan</h2>
          </div>
          <div className="faq-list">
            <details open>
              <summary>Apakah rekomendasinya sesuai kebutuhan kalori saya?</summary>
              <p>
                Ya. Sistem membagi kebutuhan kalori harian ke empat waktu makan
                lalu mencari menu terdekat pada setiap bagian.
              </p>
            </details>
            <details>
              <summary>Bagaimana pantangan makanan bekerja?</summary>
              <p>
                Isi pantangan pada profil pengguna. Menu yang memakai bahan
                tersebut otomatis tidak dipilih untuk pengguna itu.
              </p>
            </details>
            <details>
              <summary>Bisa memakai menu dengan budget terbatas?</summary>
              <p>
                Bisa. Setiap menu menampilkan perkiraan harga dan pengguna dapat
                memilih menu yang paling sesuai dari daftar tersedia.
              </p>
            </details>
          </div>
        </div>
      </section>
    </>
  );
}
