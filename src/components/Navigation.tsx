'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LanguageSwitch, useLanguage } from './Language';
import { CashIcon, DashboardIcon, InventoryIcon, ProductIcon, ReportIcon, TransactionIcon } from './Icons';

const sections = [
  { href: '/', label: 'Dashboard', icon: DashboardIcon },
  { href: '/transactions', label: 'Transaksi', icon: TransactionIcon },
  { href: '/products', label: 'Produk', icon: ProductIcon },
  { href: '/inventory', label: 'Stok', icon: InventoryIcon },
  { href: '/reports', label: 'Laporan', icon: ReportIcon },
] as const;

export default function Navigation() {
  const { t, tm } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const current = (href: string) =>
    pathname === href || (href !== '/' && pathname.startsWith(href)) ? 'page' as const : undefined;

  useEffect(() => {
    if (!isMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isMenuOpen]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Go to the login page even if logout fails
      router.push('/login');
      setIsLoggingOut(false);
    }
  };

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <>
      <header className="topbar">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 rounded-lg font-semibold tracking-tight text-gray-900">
            <CashIcon className="h-6 w-6 text-blue-600" />
            Peti Cash
          </Link>

          <nav aria-label={t('Utama')} className="hidden gap-1 md:flex">
            {sections.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={current(href)} className="nav-link">{tm(label)}</Link>
            ))}
            <Link href="/invoice" aria-current={current('/invoice')} className="nav-link">{t('Invoice')}</Link>
          </nav>

          <div ref={menuRef} className="relative">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-expanded={isMenuOpen}
              aria-controls="account-menu"
              className="nav-link"
            >
              <span className="hidden md:inline">{t('Pengaturan')}</span>
              <span className="md:hidden">Menu</span>
              <svg className="ml-1 h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <div id="account-menu" className="menu" data-open={isMenuOpen} inert={!isMenuOpen}>
              <Link href="/invoice" onClick={closeMenu} aria-current={current('/invoice')} className="menu-item md:hidden">
                {t('Invoice')}
              </Link>
              <Link href="/settings" onClick={closeMenu} aria-current={current('/settings')} className="menu-item">
                {t('Ubah Password')}
              </Link>
              <button type="button" onClick={handleLogout} disabled={isLoggingOut} className="menu-item">
                {isLoggingOut ? t('Keluar...') : t('Keluar')}
              </button>
              <div className="menu-language">
                <LanguageSwitch />
              </div>
            </div>
          </div>
        </div>
      </header>

      <nav aria-label={t('Utama')} className="tabbar md:hidden">
        {sections.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={current(href)}>
            <Icon className="h-6 w-6" />
            {tm(label)}
          </Link>
        ))}
      </nav>
    </>
  );
}
