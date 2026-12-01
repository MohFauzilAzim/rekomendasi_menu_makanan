import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-inner">
          <div>
            <Link className="brand" href="/">
              <span className="brand-mark">MH</span>
              <span>Menu Harian</span>
            </Link>
            <p className="footer-text">
              Bantu makan teratur dengan rekomendasi yang disesuaikan kebutuhan
              kalori, budget, dan pantangan.
            </p>
          </div>
          <nav className="footer-nav" aria-label="Navigasi footer">
            <Link href="/pengguna">Profil pengguna</Link>
            <Link href="/menu">Daftar menu</Link>
            <Link href="/rekomendasi">Buat rekomendasi</Link>
          </nav>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} Menu Harian
        </div>
      </div>
    </footer>
  );
}
