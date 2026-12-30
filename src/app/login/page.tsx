'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BarList, MonthlyColumns } from '@/components/Charts';
import { CashIcon } from '@/components/Icons';
import { LanguageSwitch, useLanguage } from '@/components/Language';
import { Stats } from '@/components/ui';
import { formatIdr, formatSgd } from '@/lib/format';

/** A small picture of the app, drawn with the app's own components */
function Preview() {
  const { t, tm, formatMonthLabel } = useLanguage();
  return (
    <figure className="preview">
      <div aria-hidden="true">
        <Stats
          items={[
            { label: t('Total Pendapatan (SGD)'), value: formatSgd(2480) },
            { label: t('Total Modal (IDR)'), value: formatIdr(11200000) },
          ]}
        />
        <div className="grid grid-cols-2 gap-4">
          <div className="card">
            <MonthlyColumns
              labels={['Jan 2026', 'Feb 2026', 'Mar 2026'].map(formatMonthLabel)}
              values={[1240, 1860, 2480]}
              format={(value) => `$${value.toLocaleString('en-US')}`}
              empty=""
            />
          </div>
          <div className="card">
            <BarList data={{ Transfer: 46, [tm('Tunai')]: 32, 'E-Wallet': 22 }} format={(value) => `${value}%`} empty="" />
          </div>
        </div>
      </div>
      <figcaption className="mt-4 text-xs text-gray-500">{t('Contoh tampilan, bukan data sebenarnya')}</figcaption>
    </figure>
  );
}

export default function LoginPage() {
  const { t, tm } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  // Redirect if already authenticated
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/verify');
        if (response.ok) {
          router.push('/');
        }
      } catch (error) {
        // Not authenticated, stay on login page
      }
    };
    checkAuth();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (data.success) {
        // Redirect to dashboard
        router.push('/');
      } else {
        setError(data.error || 'Login gagal');
      }
    } catch (error) {
      setError('Terjadi kesalahan saat login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="front">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <p className="flex items-center gap-2 font-semibold tracking-tight">
          <CashIcon className="h-6 w-6 text-blue-600" />
          Peti Cash
        </p>
        <LanguageSwitch short />
      </header>

      <main className="front-main">
        <div className="front-intro">
          <h1 className="front-title">
            <span>{t('Jual dalam SGD.')}</span>
            <span>{t('Modal dalam IDR.')}</span>
            <span className="text-blue-600">{t('Semua tercatat.')}</span>
          </h1>
          <p className="front-lead">
            {t('Penjualan, stok, invoice, dan laporan bulanan untuk usaha retail Anda.')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="front-form">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{t('Masuk')}</h2>
            <p className="mt-1 text-gray-600">{t('Gunakan akun toko Anda.')}</p>
          </div>

          <div>
            <label htmlFor="username" className="field-label">Username</label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              className="input-field"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
            />
          </div>

          <div>
            <label htmlFor="password" className="field-label">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          {error && <p role="alert" className="form-error">{tm(error)}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <span className="spinner" />}
            {loading ? t('Memproses...') : t('Masuk')}
          </button>
        </form>

        <Preview />
      </main>
    </div>
  );
}
