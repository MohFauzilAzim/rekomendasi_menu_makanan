import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ConfirmForm } from '@/components/ConfirmForm';
import { getSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Rekomendasi' };

const PORSI = [
  { waktu: 'Sarapan', ratio: 0.25 },
  { waktu: 'Makan Siang', ratio: 0.35 },
  { waktu: 'Makan Malam', ratio: 0.3 },
  { waktu: 'Camilan', ratio: 0.1 },
] as const;

const WAKTU_ORDER: Record<string, number> = {
  Sarapan: 1,
  'Makan Siang': 2,
  'Makan Malam': 3,
  Camilan: 4,
};

interface UserRow {
  id_pengguna: number;
  nama_pengguna: string;
  kebutuhan_kalori: number;
}

interface RekomendasiRow {
  id_rekomendasi: number;
  id_pengguna: number;
  id_menu: number;
  tanggal: string;
  waktu_makan: string;
  skor_kecocokan: number;
  status: 'Disarankan' | 'Dipilih' | 'Dilewati';
  rating: number | null;
  pengguna: { nama_pengguna: string } | null;
  menu: { nama_menu: string; kalori: number } | null;
}

function buildQuery(idp: number, tgl: string, pesan?: string): string {
  const params = new URLSearchParams();
  if (idp) params.set('id_pengguna', String(idp));
  if (tgl) params.set('tanggal', tgl);
  if (pesan) params.set('pesan', pesan);
  const qs = params.toString();
  return qs ? `/rekomendasi?${qs}` : '/rekomendasi';
}

async function buatRekomendasi(formData: FormData) {
  'use server';
  const supabase = getSupabase();
  const idp = Number(formData.get('id_pengguna') ?? 0);
  const tgl = String(formData.get('tanggal') ?? '');
  if (!idp || !tgl) redirect('/rekomendasi');

  const [{ data: user }, { data: pantangan }, { data: menusRaw }] =
    await Promise.all([
      supabase
        .from('pengguna')
        .select('kebutuhan_kalori')
        .eq('id_pengguna', idp)
        .single(),
      supabase
        .from('pantangan_pengguna')
        .select('id_bahan')
        .eq('id_pengguna', idp),
      supabase
        .from('menu')
        .select(
          'id_menu, kalori, kategori_menu(nama_kategori), menu_bahan(id_bahan)'
        ),
    ]);

  if (!user) redirect(buildQuery(idp, tgl));

  await supabase
    .from('rekomendasi_harian')
    .delete()
    .eq('id_pengguna', idp)
    .eq('tanggal', tgl)
    .eq('status', 'Disarankan');

  const { data: existingRows } = await supabase
    .from('rekomendasi_harian')
    .select('id_menu')
    .eq('id_pengguna', idp)
    .eq('tanggal', tgl);

  const pantanganSet = new Set((pantangan ?? []).map((p) => p.id_bahan));
  const usedMenus = new Set((existingRows ?? []).map((r) => r.id_menu));

  type MenuCandidate = {
    id_menu: number;
    kalori: number;
    kategori_menu: { nama_kategori: string } | null;
    menu_bahan: { id_bahan: number }[];
  };
  const menus = (menusRaw ?? []) as unknown as MenuCandidate[];

  const inserts: {
    id_pengguna: number;
    id_menu: number;
    tanggal: string;
    waktu_makan: string;
    skor_kecocokan: number;
    status: string;
  }[] = [];

  for (const { waktu, ratio } of PORSI) {
    const target = user.kebutuhan_kalori * ratio;
    const candidates = menus
      .filter((m) => {
        if (m.kategori_menu?.nama_kategori !== waktu) return false;
        if (usedMenus.has(m.id_menu)) return false;
        return !m.menu_bahan.some((mb) => pantanganSet.has(mb.id_bahan));
      })
      .sort(
        (a, b) => Math.abs(a.kalori - target) - Math.abs(b.kalori - target)
      );

    const best = candidates[0];
    if (!best) continue;

    usedMenus.add(best.id_menu);
    const skor =
      Math.round(
        Math.max(0, 100 - (Math.abs(best.kalori - target) / target) * 100) * 10
      ) / 10;

    inserts.push({
      id_pengguna: idp,
      id_menu: best.id_menu,
      tanggal: tgl,
      waktu_makan: waktu,
      skor_kecocokan: skor,
      status: 'Disarankan',
    });
  }

  if (inserts.length > 0) {
    await supabase.from('rekomendasi_harian').insert(inserts);
  }

  redirect(
    buildQuery(
      idp,
      tgl,
      `${inserts.length} rekomendasi dibuat. Menu yang mengandung bahan pantangan otomatis dilewati.`
    )
  );
}

async function ubahRekomendasi(formData: FormData) {
  'use server';
  const supabase = getSupabase();
  const id = Number(formData.get('id'));
  const idp = Number(formData.get('id_pengguna') ?? 0);
  const tgl = String(formData.get('tanggal') ?? '');
  const status = String(formData.get('status') ?? 'Disarankan');
  const ratingStr = String(formData.get('rating') ?? '').trim();
  const rating = ratingStr === '' ? null : Number(ratingStr);

  await supabase
    .from('rekomendasi_harian')
    .update({ status, rating })
    .eq('id_rekomendasi', id);

  redirect(buildQuery(idp, tgl, 'Status diperbarui.'));
}

async function hapusRekomendasi(formData: FormData) {
  'use server';
  const supabase = getSupabase();
  const id = Number(formData.get('id'));
  const idp = Number(formData.get('id_pengguna') ?? 0);
  const tgl = String(formData.get('tanggal') ?? '');

  await supabase.from('rekomendasi_harian').delete().eq('id_rekomendasi', id);
  redirect(buildQuery(idp, tgl, 'Rekomendasi dihapus.'));
}

export default async function RekomendasiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const idp = typeof sp.id_pengguna === 'string' ? Number(sp.id_pengguna) || 0 : 0;
  const tgl =
    typeof sp.tanggal === 'string' && sp.tanggal
      ? sp.tanggal
      : new Date().toISOString().slice(0, 10);
  const pesan = typeof sp.pesan === 'string' ? sp.pesan : '';

  const supabase = getSupabase();
  const { data: usersRaw } = await supabase
    .from('pengguna')
    .select('id_pengguna, nama_pengguna, kebutuhan_kalori')
    .order('nama_pengguna');
  const users = (usersRaw ?? []) as UserRow[];

  let query = supabase
    .from('rekomendasi_harian')
    .select(
      'id_rekomendasi, id_pengguna, id_menu, tanggal, waktu_makan, skor_kecocokan, status, rating, pengguna(nama_pengguna), menu(nama_menu, kalori)'
    );

  if (idp) {
    query = query.eq('id_pengguna', idp).eq('tanggal', tgl);
  } else {
    query = query
      .order('tanggal', { ascending: false })
      .order('id_pengguna', { ascending: true })
      .order('id_rekomendasi', { ascending: true });
  }

  const { data: dataRaw } = await query;
  let data = (dataRaw ?? []) as unknown as RekomendasiRow[];

  if (idp) {
    data = [...data].sort(
      (a, b) =>
        (WAKTU_ORDER[a.waktu_makan] ?? 99) - (WAKTU_ORDER[b.waktu_makan] ?? 99)
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-heading">
          <h1>Rekomendasi</h1>
        </div>
        {pesan && <div className="pesan">{pesan}</div>}

        <div className="box">
          <form method="get" action="/rekomendasi" className="form-grid">
            <div className="field">
              <label htmlFor="filter_pengguna">Pengguna</label>
              <select
                id="filter_pengguna"
                name="id_pengguna"
                defaultValue={idp ? String(idp) : ''}
              >
                <option value="">Semua pengguna</option>
                {users.map((u) => (
                  <option key={u.id_pengguna} value={u.id_pengguna}>
                    {u.nama_pengguna} ({u.kebutuhan_kalori} kkal)
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filter_tanggal">Tanggal</label>
              <input
                id="filter_tanggal"
                type="date"
                name="tanggal"
                defaultValue={tgl}
              />
            </div>
            <div className="field">
              <button type="submit">Tampilkan rekomendasi</button>
            </div>
          </form>

          {idp ? (
            <form action={buatRekomendasi} className="actions">
              <input type="hidden" name="id_pengguna" value={idp} />
              <input type="hidden" name="tanggal" value={tgl} />
              <button type="submit">Buat rekomendasi untuk tanggal ini</button>
              <small>
                Pilih menu sesuai kalori harian dan pantangan pengguna.
              </small>
            </form>
          ) : users.length === 0 ? (
            <p className="empty">
              Belum ada pengguna. Tambahkan profil terlebih dahulu di halaman{' '}
              <Link href="/pengguna">Pengguna</Link>.
            </p>
          ) : null}
        </div>

        <div className="box table-wrap">
          <h2>Daftar rekomendasi</h2>
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Pengguna</th>
                <th>Waktu makan</th>
                <th>Menu</th>
                <th>Kalori</th>
                <th>Skor</th>
                <th>Status</th>
                <th>Rating</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <div className="empty">
                      Belum ada rekomendasi pada pilihan ini. Pilih pengguna lalu
                      klik &quot;Buat rekomendasi&quot;.
                    </div>
                  </td>
                </tr>
              ) : (
                data.map((r) => (
                  <tr key={r.id_rekomendasi}>
                    <td>{r.tanggal}</td>
                    <td>{r.pengguna?.nama_pengguna ?? '-'}</td>
                    <td>{r.waktu_makan}</td>
                    <td>{r.menu?.nama_menu ?? '-'}</td>
                    <td>{r.menu?.kalori ?? 0} kkal</td>
                    <td>{r.skor_kecocokan}</td>
                    <td>
                      <form action={ubahRekomendasi} className="actions">
                        <input type="hidden" name="id" value={r.id_rekomendasi} />
                        <input type="hidden" name="id_pengguna" value={idp} />
                        <input type="hidden" name="tanggal" value={tgl} />
                        <label
                          className="skip-link"
                          htmlFor={`status_${r.id_rekomendasi}`}
                        >
                          Status
                        </label>
                        <select
                          id={`status_${r.id_rekomendasi}`}
                          name="status"
                          defaultValue={r.status}
                        >
                          <option value="Disarankan">Disarankan</option>
                          <option value="Dipilih">Dipilih</option>
                          <option value="Dilewati">Dilewati</option>
                        </select>
                        <input
                          type="hidden"
                          name="rating"
                          value={r.rating ?? ''}
                        />
                        <button className="btn-small" type="submit">
                          Simpan
                        </button>
                      </form>
                    </td>
                    <td>
                      <form action={ubahRekomendasi} className="actions">
                        <input type="hidden" name="id" value={r.id_rekomendasi} />
                        <input type="hidden" name="id_pengguna" value={idp} />
                        <input type="hidden" name="tanggal" value={tgl} />
                        <input type="hidden" name="status" value={r.status} />
                        <label
                          className="skip-link"
                          htmlFor={`rating_${r.id_rekomendasi}`}
                        >
                          Rating
                        </label>
                        <select
                          id={`rating_${r.id_rekomendasi}`}
                          name="rating"
                          defaultValue={r.rating ?? ''}
                        >
                          <option value="">-</option>
                          {[1, 2, 3, 4, 5].map((i) => (
                            <option key={i} value={i}>
                              {i}
                            </option>
                          ))}
                        </select>
                        <button className="btn-small" type="submit">
                          Simpan
                        </button>
                      </form>
                    </td>
                    <td>
                      <ConfirmForm
                        action={hapusRekomendasi}
                        confirmMessage="Hapus rekomendasi ini?"
                      >
                        <input type="hidden" name="id" value={r.id_rekomendasi} />
                        <input type="hidden" name="id_pengguna" value={idp} />
                        <input type="hidden" name="tanggal" value={tgl} />
                        <button className="btn-small btn-danger" type="submit">
                          Hapus
                        </button>
                      </ConfirmForm>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
