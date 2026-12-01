import type { Metadata, Viewport } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Beranda - Menu Harian',
    template: '%s - Menu Harian',
  },
  description:
    'Rencanakan sarapan sampai camilan dengan kalori, budget, dan pantangan yang tepat.',
};

export const viewport: Viewport = {
  themeColor: '#20533a',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <a className="skip-link" href="#konten">
          Lewati ke konten
        </a>
        <SiteHeader />
        <main id="konten">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
