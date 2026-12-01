import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ConfirmForm } from '@/components/ConfirmForm';
import { formatRupiah, getSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Menu' };

interface KategoriRow {
  id_kategori: number;
  nama_kategori: string;
}

interface MenuRow {
  id_menu: number;
  id_kategori: number;
  nama_menu: string;
  kalori: number;
  protein: number;
  karbohidrat: number;
  lemak: number;
  harga_estimasi: number;
  waktu_masak: number;
  kategori_menu: { nama_kategori: string } | null;
  menu_bahan: { bahan: { nama_bahan: string } | null }[];
}

async function simpanMenu(formData: FormData) {
  'use server';
  const supabase = getSupabase();
  const idStr = String(formData.get('id_menu') ?? '').trim();
  const payload = {
    id_kategori: Number(formData.get('id_kategori')),
    nama_menu: String(formData.get('nama_menu') ?? '').trim(),
    kalori: Math.round(Number(formData.get('kalori') ?? 0)),
    protein: Number(formData.get('protein') ?? 0),
    karbohidrat: Number(formData.get('karbohidrat') ?? 0),
    lemak: Number(formData.get('lemak') ?? 0),
    harga_estimasi: Math.round(Number(formData.get('harga_estimasi') ?? 0)),
    waktu_masak: Math.round(Number(formData.get('waktu_masak') ?? 0)),
  };

  if (idStr) {
    await supabase.from('menu').update(payload).eq('id_menu', Number(idStr));
  } else {
    await supabase.from('menu').insert(payload);
  }

  redirect(`/menu?pesan=${encodeURIComponent('Menu disimpan.')}`);
}

async function hapusMenu(formData: FormData) {
  'use server';
  const id = Number(formData.get('id_menu'));
  const supabase = getSupabase();
  await supabase.from('menu').delete().eq('id_menu', id);
  redirect(`/menu?pesan=${encodeURIComponent('Menu dihapus.')}`);
}

export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pesan = typeof sp.pesan === 'string' ? sp.pesan : '';
  const editId = typeof sp.edit === 'string' ? Number(sp.edit) : 0;

  const supabase = getSupabase();
  const [{ data: katRaw }, { data: menuRaw }] = await Promise.all([
    supabase
      .from('kategori_menu')
      .select('id_kategori, nama_kategori')
      .order('id_kategori', { ascending: true }),
    supabase
      .from('menu')
      .select(
        '*, kategori_menu(nama_kategori), menu_bahan(bahan(nama_bahan))'
      )
      .order('id_kategori', { ascending: true })
      .order('id_menu', { ascending: true }),
  ]);

  const kategori = (katRaw ?? []) as KategoriRow[];
  const menu = (menuRaw ?? []) as unknown as MenuRow[];
  const edit = editId ? menu.find((m) => m.id_menu === editId) ?? null : null;

  return (
    <div className="page">
      <div className="container">
        <div className="page-heading">
          <h1>Menu</h1>
        </div>
        {pesan && <div className="pesan">{pesan}</div>}

        <div className="box">
          <h2>{edit ? 'Ubah menu' : 'Tambah menu'}</h2>
          <form action={simpanMenu} className="form-grid">
            <input type="hidden" name="id_menu" value={edit?.id_menu ?? ''} />
            <div className="field">
              <label htmlFor="nama_menu">Nama menu</label>
              <input
                id="nama_menu"
                name="nama_menu"
                required
                defaultValue={edit?.nama_menu ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="id_kategori">Kategori</label>
              <select
                id="id_kategori"
                name="id_kategori"
                defaultValue={edit?.id_kategori ?? kategori[0]?.id_kategori}
              >
                {kategori.map((k) => (
                  <option key={k.id_kategori} value={k.id_kategori}>
                    {k.nama_kategori}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="kalori">Kalori (kkal)</label>
              <input
                id="kalori"
                type="number"
                name="kalori"
                required
                defaultValue={edit?.kalori ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="protein">Protein (g)</label>
              <input
                id="protein"
                type="number"
                step="0.1"
                name="protein"
                required
                defaultValue={edit?.protein ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="karbohidrat">Karbohidrat (g)</label>
              <input
                id="karbohidrat"
                type="number"
                step="0.1"
                name="karbohidrat"
                required
                defaultValue={edit?.karbohidrat ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="lemak">Lemak (g)</label>
              <input
                id="lemak"
                type="number"
                step="0.1"
                name="lemak"
                required
                defaultValue={edit?.lemak ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="harga_estimasi">Harga estimasi (Rp)</label>
              <input
                id="harga_estimasi"
                type="number"
                name="harga_estimasi"
                required
                defaultValue={edit?.harga_estimasi ?? ''}
              />
            </div>
            <div className="field">
              <label htmlFor="waktu_masak">Waktu masak (menit)</label>
              <input
                id="waktu_masak"
                type="number"
                name="waktu_masak"
                required
                defaultValue={edit?.waktu_masak ?? ''}
              />
            </div>
            <div className="field">
              <button type="submit">Simpan menu</button>
              {edit && (
                <>
                  {' '}
                  <Link className="btn btn-secondary" href="/menu">
                    Batal
                  </Link>
                </>
              )}
            </div>
          </form>
        </div>

        <div className="box table-wrap">
          <h2>Daftar menu</h2>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Menu</th>
                <th>Kategori</th>
                <th>Kalori</th>
                <th>P / K / L (g)</th>
                <th>Harga</th>
                <th>Masak</th>
                <th>Bahan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {menu.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <div className="empty">
                      Belum ada menu. Lengkapi form Tambah menu di atas.
                    </div>
                  </td>
                </tr>
              ) : (
                menu.map((r) => {
                  const bahanList = r.menu_bahan
                    .map((mb) => mb.bahan?.nama_bahan)
                    .filter((n): n is string => Boolean(n))
                    .sort((a, b) => a.localeCompare(b))
                    .join(', ');
                  return (
                    <tr key={r.id_menu}>
                      <td>{r.id_menu}</td>
                      <td>{r.nama_menu}</td>
                      <td>{r.kategori_menu?.nama_kategori ?? '-'}</td>
                      <td>{r.kalori} kkal</td>
                      <td>
                        {r.protein} / {r.karbohidrat} / {r.lemak}
                      </td>
                      <td>{formatRupiah(r.harga_estimasi)}</td>
                      <td>{r.waktu_masak} mnt</td>
                      <td>{bahanList}</td>
                      <td>
                        <div className="actions">
                          <Link
                            className="btn btn-small"
                            href={`/menu?edit=${r.id_menu}`}
                          >
                            Ubah
                          </Link>
                          <ConfirmForm
                            action={hapusMenu}
                            confirmMessage="Hapus menu ini?"
                          >
                            <input
                              type="hidden"
                              name="id_menu"
                              value={r.id_menu}
                            />
                            <button className="btn-small btn-danger" type="submit">
                              Hapus
                            </button>
                          </ConfirmForm>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
