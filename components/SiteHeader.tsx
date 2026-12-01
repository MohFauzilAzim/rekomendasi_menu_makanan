'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const NAV = [
  { href: '/', label: 'Beranda' },
  { href: '/dashboard', label: 'Ringkasan' },
  { href: '/pengguna', label: 'Pengguna' },
  { href: '/menu', label: 'Menu' },
  { href: '/rekomendasi', label: 'Rekomendasi', action: true },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
    setOpen(false);
  }, [pathname]);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="brand" href="/" aria-label="Menu Harian">
          <span className="brand-mark">MH</span>
          <span>Menu Harian</span>
        </Link>
        <button
          className="nav-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="navigasi-utama"
          aria-label="Buka menu"
          onClick={() => setOpen((v) => !v)}
        >
          ☰
        </button>
        <nav
          className={`site-nav${open ? ' open' : ''}`}
          id="navigasi-utama"
          aria-label="Navigasi utama"
        >
          {NAV.map((item) => {
            const active = (pendingHref ?? pathname) === item.href;
            const cls = [
              item.action ? 'nav-action' : '',
              active ? 'on' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cls || undefined}
                onClick={() => {
                  if (item.href !== pathname) setPendingHref(item.href);
                  setOpen(false);
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
