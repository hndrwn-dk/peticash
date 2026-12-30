'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';
import { useLanguage } from '@/components/Language';
import { PageHeader } from '@/components/ui';
import { requestPasswordHash } from '@/lib/change-password';

export default function SettingsPage() {
  const { t, tm } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [newHash, setNewHash] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNewHash('');

    if (newPassword !== confirmPassword) {
      setError('Password baru dan konfirmasi password tidak sama');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password baru minimal 8 karakter');
      return;
    }

    setIsLoading(true);

    try {
      setNewHash(await requestPasswordHash({ currentPassword, newPassword, confirmPassword }));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Gagal membuat hash password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Navigation />

      <main className="page page-narrow">
        <PageHeader
          title={t('Ubah Password')}
          subtitle={t('Password disimpan di pengaturan server, jadi formulir ini hanya membuat hash untuk password baru. Password berubah setelah hash itu dipasang dan aplikasi di-deploy ulang.')}
        />

        <form onSubmit={handleSubmit} className="card space-y-5">
          <div>
            <label htmlFor="currentPassword" className="field-label">{t('Password Lama')}</label>
            <input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="newPassword" className="field-label">{t('Password Baru')}</label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-field"
            />
            <p className="field-help">{t('Minimal 8 karakter')}</p>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="field-label">{t('Konfirmasi Password Baru')}</label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-field"
            />
          </div>

          {error && <p role="alert" className="form-error">{tm(error)}</p>}

          {newHash && (
            <div role="status" className="space-y-3 rounded-xl bg-yellow-50 px-4 py-4 text-sm text-yellow-900">
              <p className="font-semibold">{t('Password belum berubah. Selesaikan langkah berikut:')}</p>
              <ol className="list-inside list-decimal space-y-1">
                <li>{t('Salin hash di bawah ini.')}</li>
                <li>
                  {t('Di Vercel, buka Settings, lalu Environment Variables, dan ganti nilai AUTH_PASSWORD_HASH dengan hash tersebut.')}
                </li>
                <li>{t('Deploy ulang aplikasi.')}</li>
                <li>{t('Login dengan password baru. Sebelum itu, password lama masih berlaku.')}</li>
              </ol>
              <code className="block select-all break-all rounded-lg bg-white px-3 py-2">{newHash}</code>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => router.back()} className="btn-secondary">{t('Batal')}</button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? t('Memproses...') : t('Buat Hash Password')}
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
