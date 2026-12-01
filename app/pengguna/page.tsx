import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ConfirmForm } from '@/components/ConfirmForm';
import { getSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pengguna' };

interface PenggunaRow {
  id_pengguna: number;
  nama_pengguna: string;
  email: string;
  jenis_kelamin: 'L' | 'P';
  tanggal_lahir: string;
  berat_badan: number;
  tinggi_badan: number;
  tingkat_aktivitas: 'Ringan' | 'Sedang' | 'Berat';
  kebutuhan_kalori: number;
}

interface PantanganRow {
  id_pengguna: number;
  id_bahan: number;
  alasan: string;
  bahan: { nama_bahan: string } | null;
}

interface BahanRow {
  id_bahan: number;
  nama_bahan: string;
}

function hitungUmur(tanggalLahir: string): number {
  const lahir = new Date(tanggalLahir);
  const kini = new Date();
  let umur = kini.getFullYear() - lahir.getFullYear();
  const bulan = kini.getMonth() - lahir.getMonth();
  if (bulan < 0 || (bulan === 0 && kini.getDate() < lahir.getDate())) {
    umur -= 1;
  }
  return Math.max(15, umur);
}

async function simpanPengguna(formData: FormData) {
  'use server';
  const supabase = getSupabase();
  const idStr = String(formData.get('id_pengguna') ?? '').trim();
  const nama_pengguna = String(formData.get('nama_pengguna') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const jenis_kelamin = String(formData.get('jenis_kelamin') ?? 'L') as 'L' | 'P';
  const tanggal_lahir = String(formData.get('tanggal_lahir') ?? '');
  const berat_badan = Number(formData.get('berat_badan') ?? 0);
  const tinggi_badan = Number(formData.get('tinggi_badan') ?? 0);
  const tingkat_aktivitas = String(
    formData.get('tingkat_aktivitas') ?? 'Sedang'
  ) as 'Ringan' | 'Sedang' | 'Berat';
  const kalStr = String(formData.get('kebutuhan_kalori') ?? '').trim();

  const faktorMap = { Ringan: 1.375, Sedang: 1.55, Berat: 1.725 };
  const umur = hitungUmur(tanggal_lahir);
  const bmr =
    10 * berat_badan +
    6.25 * tinggi_badan -
    5 * umur +
    (jenis_kelamin === 'L' ? 5 : -161);
  const kebutuhan_kalori =
    kalStr !== ''
      ? Math.round(Number(kalStr))
      : Math.round(bmr * (faktorMap[tingkat_aktivitas] ?? 1.55));

  const payload = {
    nama_pengguna,
    email,
    jenis_kelamin,
    tanggal_lahir,
    berat_badan,
    tinggi_badan,
    tingkat_aktivitas,
    kebutuhan_kalori,
  };

  const { error } = idStr
    ? await supabase
        .from('pengguna')
        .update(payload)
        .eq('id_pengguna', Number(idStr))
    : await supabase.from('pengguna').insert(payload);

  if (error) {
    const msg =
      error.code === '23505'
        ? 'Email sudah dipakai pengguna lain.'
        : 'Gagal menyimpan data pengguna.';
    redirect(`/pengguna?error=${encodeURIComponent(msg)}`);
  }

  redirect(`/pengguna?pesan=${encodeURIComponent('Data pengguna disimpan.')}`);
}

async function hapusPengguna(formData: FormData) {
  'use server';
  const id = Number(formData.get('id_pengguna'));
  const supabase = getSupabase();
  await supabase.from('pengguna').delete().eq('id_pengguna', id);
  redirect(`/pengguna?pesan=${encodeURIComponent('Pengguna dihapus.')}`);
}

async function tambahPantangan(formData: FormData) {
  'use server';
  const supabase = getSupabase();
  const id_pengguna = Number(formData.get('id_pengguna'));
  const id_bahan = Number(formData.get('id_bahan'));
  const alasan = String(formData.get('alasan') ?? 'Alergi');
  await supabase
    .from('pantangan_pengguna')
    .upsert({ id_pengguna, id_bahan, alasan }, { onConflict: 'id_pengguna,id_bahan' });
  redirect(`/pengguna?pesan=${encodeURIComponent('Pantangan disimpan.')}`);
}

async function hapusPantangan(formData: FormData) {
  'use server';
  const supabase = getSupabase();
  const id_pengguna = Number(formData.get('id_pengguna'));
  const id_bahan = Number(formData.get('id_bahan'));
  await supabase
    .from('pantangan_pengguna')
    .delete()
    .eq('id_pengguna', id_pengguna)
    .eq('id_bahan', id_bahan);
  redirect(`/pengguna?pesan=${encodeURIComponent('Pantangan dihapus.')}`);
}

export default async function PenggunaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pesan = typeof sp.pesan === 'string' ? sp.pesan : '';
  const errorMsg = typeof sp.error === 'string' ? sp.error : '';
  const editId = typeof sp.edit === 'string' ? Number(sp.edit) : 0;

  const supabase = getSupabase();
  const [{ data: penggunaRaw }, { data: pantanganRaw }, { data: bahanRaw }] =
    await Promise.all([
      supabase.from('pengguna').select('*').order('id_pengguna', { ascending: true }),
      supabase
        .from('pantangan_pengguna')
        .select('id_pengguna, id_bahan, alasan, bahan(nama_bahan)'),
      supabase.from('bahan').select('id_bahan, nama_bahan').order('nama_bahan'),
    ]);

  const pengguna = (penggunaRaw ?? []) as PenggunaRow[];
  const pantangan = (pantanganRaw ?? []) as unknown as PantanganRow[];
  const bahan = (bahanRaw ?? []) as BahanRow[];
  const edit = editId
    ? pengguna.find((u) => u.id_pengguna === editId) ?? null
    : null;

  const pantMap = new Map<number, PantanganRow[]>();
  for (const x of pantangan) {
    const arr = pantMap.get(x.id_pengguna) ?? [];
    arr.push(x);
    pantMap.set(x.id_pengguna, arr);
  }

  const usersSorted = [...pengguna].sort((a, b) =>
    a.nama_pengguna.localeCompare(b.nama_pengguna)
  );

  return (
    <div className="page">
      <div className="container">
        <div className="page-heading">
          <h1>Pengguna</h1>
        </div>
        {pesan && <div className="pesan">{pesan}</div>}
        {errorMsg && <div className="pesan pesan-error">{errorMsg}</div>}

        <div className="box">
          <h2>{edit ? 'Ubah pengguna' : 'Tambah pengguna'}</h2>
          <form action={simpanPengguna} className="form-grid">
            <input
              type="hidden"
              name="id_pengguna"
              value={edit?.id_pengguna ?? ''}
            />
            <div className="field">
              <label htmlFor="nama_pengguna">Nama</label>
              <input
                id="nama_pengguna"
                name="nama_pengguna"
                required
                defaultValue={edit?.nama_pengguna ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                name="email"
                required
                defaultValue={edit?.email ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="jenis_kelamin">Jenis kelamin</label>
              <select
                id="jenis_kelamin"
                name="jenis_kelamin"
                defaultValue={edit?.jenis_kelamin ?? 'L'}
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="tanggal_lahir">Tanggal lahir</label>
              <input
                id="tanggal_lahir"
                type="date"
                name="tanggal_lahir"
                required
                defaultValue={edit?.tanggal_lahir ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="berat_badan">Berat (kg)</label>
              <input
                id="berat_badan"
                type="number"
                step="0.1"
                name="berat_badan"
                required
                defaultValue={edit?.berat_badan ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="tinggi_badan">Tinggi (cm)</label>
              <input
                id="tinggi_badan"
                type="number"
                step="0.1"
                name="tinggi_badan"
                required
                defaultValue={edit?.tinggi_badan ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="tingkat_aktivitas">Aktivitas</label>
              <select
                id="tingkat_aktivitas"
                name="tingkat_aktivitas"
                defaultValue={edit?.tingkat_aktivitas ?? 'Ringan'}
              >
                <option value="Ringan">Ringan</option>
                <option value="Sedang">Sedang</option>
                <option value="Berat">Berat</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="kebutuhan_kalori">
                Kebutuhan kalori (kosong = hitung otomatis)
              </label>
              <input
                id="kebutuhan_kalori"
                type="number"
                name="kebutuhan_kalori"
                defaultValue={edit?.kebutuhan_kalori ?? ''}
              />
            </div>
            <div className="field">
              <button type="submit">Simpan pengguna</button>
              {edit && (
                <>
                  {' '}
                  <Link className="btn btn-secondary" href="/pengguna">
                    Batal
                  </Link>
                </>
              )}
            </div>
          </form>
        </div>

        <div className="box table-wrap">
          <h2>Daftar pengguna</h2>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama</th>
                <th>Email</th>
                <th>JK</th>
                <th>Lahir</th>
                <th>BB/TB</th>
                <th>Aktivitas</th>
                <th>Kalori/hari</th>
                <th>Pantangan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {pengguna.length === 0 ? (
                <tr>
                  <td colSpan={10}>
                    <div className="empty">
                      Belum ada pengguna. Isi profil pertama melalui form di atas.
                    </div>
                  </td>
                </tr>
              ) : (
                pengguna.map((r) => (
                  <tr key={r.id_pengguna}>
                    <td>{r.id_pengguna}</td>
                    <td>{r.nama_pengguna}</td>
                    <td>{r.email}</td>
                    <td>{r.jenis_kelamin}</td>
                    <td>{r.tanggal_lahir}</td>
                    <td>
                      {r.berat_badan} / {r.tinggi_badan}
                    </td>
                    <td>{r.tingkat_aktivitas}</td>
                    <td>{r.kebutuhan_kalori}</td>
                    <td>
                      {(pantMap.get(r.id_pengguna) ?? []).map((x) => (
                        <ConfirmForm
                          key={`${x.id_pengguna}-${x.id_bahan}`}
                          action={hapusPantangan}
                          confirmMessage="Hapus pantangan ini?"
                        >
                          <input
                            type="hidden"
                            name="id_pengguna"
                            value={x.id_pengguna}
                          />
                          <input type="hidden" name="id_bahan" value={x.id_bahan} />
                          <span className="tag">
                            {x.bahan?.nama_bahan ?? '-'} ({x.alasan})
                          </span>
                          <button
                            className="btn-small btn-danger"
                            type="submit"
                            title="Hapus pantangan"
                          >
                            ×
                          </button>
                        </ConfirmForm>
                      ))}
                    </td>
                    <td>
                      <div className="actions">
                        <Link
                          className="btn btn-small"
                          href={`/pengguna?edit=${r.id_pengguna}`}
                        >
                          Ubah
                        </Link>
                        <ConfirmForm
                          action={hapusPengguna}
                          confirmMessage="Hapus pengguna beserta data rekomendasinya?"
                        >
                          <input
                            type="hidden"
                            name="id_pengguna"
                            value={r.id_pengguna}
                          />
                          <button className="btn-small btn-danger" type="submit">
                            Hapus
                          </button>
                        </ConfirmForm>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="box">
          <h2>Tambah pantangan makanan</h2>
          {usersSorted.length === 0 || bahan.length === 0 ? (
            <div className="empty">
              Tambahkan pengguna dan bahan terlebih dahulu agar pantangan dapat
              disimpan.
            </div>
          ) : (
            <form action={tambahPantangan} className="form-grid">
              <div className="field">
                <label htmlFor="pantangan_pengguna">Pengguna</label>
                <select id="pantangan_pengguna" name="id_pengguna">
                  {usersSorted.map((u) => (
                    <option key={u.id_pengguna} value={u.id_pengguna}>
                      {u.nama_pengguna}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="pantangan_bahan">Bahan</label>
                <select id="pantangan_bahan" name="id_bahan">
                  {bahan.map((b) => (
                    <option key={b.id_bahan} value={b.id_bahan}>
                      {b.nama_bahan}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="pantangan_alasan">Alasan</label>
                <select id="pantangan_alasan" name="alasan">
                  <option value="Alergi">Alergi</option>
                  <option value="Tidak suka">Tidak suka</option>
                  <option value="Vegetarian">Vegetarian</option>
                </select>
              </div>
              <div className="field">
                <button type="submit">Simpan pantangan</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
