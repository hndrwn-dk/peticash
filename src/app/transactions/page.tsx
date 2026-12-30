'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import EditTransactionModal from '@/components/EditTransactionModal';
import Alert from '@/components/Alert';
import Dialog from '@/components/Dialog';
import { AddIcon, DeleteIcon, EditIcon } from '@/components/Icons';
import { Empty, Loading, PageHeader, Stats } from '@/components/ui';
import { Transaction } from '@/types';
import { useLanguage } from '@/components/Language';
import { formatSgd } from '@/lib/format';

export default function TransactionsPage() {
  const { t, tm, units, formatDate } = useLanguage();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<Transaction | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [alert, setAlert] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info' as 'success' | 'error' | 'warning' | 'info'
  });

  useEffect(() => {
    // Set current month as default
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    setSelectedPeriod(currentMonth);
  }, []);

  useEffect(() => {
    if (selectedPeriod) {
      loadTransactions();
    }
  }, [selectedPeriod]);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/transactions?periode=${selectedPeriod}`);
      const data = await response.json();
      
      if (data.success) {
        setTransactions(data.data);
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'complete':
        return <span className="badge badge-good">{t('Lengkap')}</span>;
      case 'incomplete':
        return <span className="badge badge-warning">{t('Belum lengkap')}</span>;
      case 'invalid':
        return <span className="badge badge-bad">{t('Tidak valid')}</span>;
      default:
        return <span className="badge">{t('Tidak diketahui')}</span>;
    }
  };

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
  };

  const handleDelete = (transaction: Transaction) => {
    setShowDeleteConfirm(transaction);
    setDeleteConfirmText(''); // Reset confirmation text
  };

  const confirmDelete = async () => {
    if (!showDeleteConfirm?.id) return;
    
    try {
      const response = await fetch(`/api/transactions/${showDeleteConfirm.id}`, {
        method: 'DELETE',
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        // Refresh transactions list
        await loadTransactions();
        setShowDeleteConfirm(null);
        setAlert({
          isOpen: true,
          title: t('Berhasil'),
          message: t('Transaksi dihapus'),
          type: 'success'
        });
      } else {
        setAlert({
          isOpen: true,
          title: t('Gagal'),
          message: tm(result.error || 'Transaksi gagal dihapus.'),
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error deleting transaction:', error);
      setAlert({
        isOpen: true,
        title: t('Gagal'),
        message: t('Transaksi gagal dihapus.'),
        type: 'error'
      });
    }
  };

  const handleSaveEdit = async (updatedTransaction: Transaction) => {
    try {
      const response = await fetch(`/api/transactions/${updatedTransaction.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedTransaction),
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        // Refresh transactions list
        await loadTransactions();
        setEditingTransaction(null);
        setAlert({
          isOpen: true,
          title: t('Berhasil'),
          message: t('Transaksi disimpan'),
          type: 'success'
        });
      } else {
        setAlert({
          isOpen: true,
          title: t('Gagal'),
          message: tm(result.error || 'Transaksi gagal disimpan.'),
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error updating transaction:', error);
      setAlert({
        isOpen: true,
        title: t('Gagal'),
        message: t('Transaksi gagal disimpan.'),
        type: 'error'
      });
    }
  };


  return (
    <>
      <Navigation />

      <main className="page">
        <PageHeader title={t('Transaksi')} subtitle={t('Lihat dan kelola penjualan Anda')}>
          <Link href="/invoice" className="btn-secondary">{t('Buat Invoice')}</Link>
          <Link href="/transactions/new" className="btn-primary">
            <AddIcon className="h-4 w-4" />
            {t('Transaksi Baru')}
          </Link>
        </PageHeader>

        <div className="mb-4 flex items-end gap-2">
          <div className="flex-1 sm:max-w-xs">
            <label htmlFor="period" className="field-label">{t('Periode')}</label>
            <input
              type="month"
              id="period"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="input-field"
            />
          </div>
          <button type="button" onClick={loadTransactions} className="btn-secondary">{t('Muat Ulang')}</button>
        </div>

        <Stats
          loading={loading}
          items={[
            { label: t('Total Pendapatan (SGD)'), value: formatSgd(transactions.reduce((sum, tx) => sum + (Number(tx.pendapatan_sgd) || 0), 0)) },
            { label: t('Total Transaksi'), value: transactions.length },
          ]}
        />

        <div className="card">
          {loading ? (
            <Loading label={t('Memuat transaksi...')} />
          ) : transactions.length === 0 ? (
            <Empty title={t('Tidak ada transaksi pada periode ini')}>{t('Pilih bulan lain atau catat penjualan baru.')}</Empty>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('Produk|satu')}</th>
                  <th className="num hidden sm:table-cell">{t('Jumlah')}</th>
                  <th className="hidden sm:table-cell">{t('Pelanggan')}</th>
                  <th className="hidden lg:table-cell">{t('Status')}</th>
                  <th className="num">{t('Pendapatan (SGD)')}</th>
                  <th><span className="sr-only">{t('Aksi')}</span></th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction, index) => (
                  <tr key={transaction.id ?? index}>
                    <td>
                      <div className="break-words font-medium">{transaction.sku}</div>
                      <div className="text-gray-500">{formatDate(transaction.tanggal)}</div>
                      <div className="text-gray-500 sm:hidden">
                        {units(transaction.qty)}{transaction.pelanggan ? ` · ${transaction.pelanggan}` : ''}
                      </div>
                      {transaction.catatan && <div className="text-xs text-gray-500">{transaction.catatan}</div>}
                    </td>
                    <td className="num hidden sm:table-cell">{transaction.qty}</td>
                    <td className="hidden sm:table-cell">
                      <div>{transaction.pelanggan || '-'}</div>
                      <div className="text-gray-500">{tm(transaction.metode_bayar || '-')}</div>
                    </td>
                    <td className="hidden lg:table-cell">{getStatusBadge(transaction.status)}</td>
                    <td className="num">
                      <div className="font-medium">
                        {transaction.pendapatan_sgd ? formatSgd(transaction.pendapatan_sgd) : '-'}
                      </div>
                      <div className="text-gray-500">@ {formatSgd(transaction.harga_jual_sgd)}</div>
                    </td>
                    <td className="num">
                      <div className="flex flex-col justify-end sm:flex-row">
                        <button
                          type="button"
                          onClick={() => handleEdit(transaction)}
                          className="icon-button"
                          title={t('Edit transaksi')}
                          aria-label={`${t('Edit transaksi')} ${transaction.sku}, ${formatDate(transaction.tanggal)}`}
                        >
                          <EditIcon className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(transaction)}
                          className="icon-button icon-button-danger"
                          title={t('Hapus transaksi')}
                          aria-label={`${t('Hapus transaksi')} ${transaction.sku}, ${formatDate(transaction.tanggal)}`}
                        >
                          <DeleteIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <Dialog open={!!editingTransaction} onClose={() => setEditingTransaction(null)} labelledBy="edit-title" wide>
        {editingTransaction && (
          <EditTransactionModal
            transaction={editingTransaction}
            onSave={handleSaveEdit}
            onCancel={() => setEditingTransaction(null)}
          />
        )}
      </Dialog>

      <Dialog open={!!showDeleteConfirm} onClose={() => setShowDeleteConfirm(null)} labelledBy="delete-title">
        {showDeleteConfirm && (
          <>
            <h2 id="delete-title" className="dialog-title">{t('Hapus transaksi ini?')}</h2>
            <dl className="my-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 rounded-xl bg-gray-50 p-4 text-sm">
              <dt className="text-gray-500">SKU</dt>
              <dd className="text-right font-medium">{showDeleteConfirm.sku}</dd>
              <dt className="text-gray-500">{t('Tanggal')}</dt>
              <dd className="text-right font-medium">{formatDate(showDeleteConfirm.tanggal)}</dd>
              <dt className="text-gray-500">{t('Jumlah')}</dt>
              <dd className="text-right font-medium">{showDeleteConfirm.qty}</dd>
              <dt className="text-gray-500">{t('Pendapatan')}</dt>
              <dd className="text-right font-medium">{formatSgd(showDeleteConfirm.pendapatan_sgd)}</dd>
            </dl>
            <label htmlFor="delete-confirm" className="field-label">
              {t('Transaksi tidak bisa dikembalikan. Ketik {word} untuk melanjutkan.', { word: t('HAPUS') })}
            </label>
            <input
              type="text"
              id="delete-confirm"
              autoComplete="off"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              className="input-field"
            />
            <div className="dialog-actions">
              <button type="button" onClick={() => setShowDeleteConfirm(null)} className="btn-secondary">{t('Batal')}</button>
              <button type="button" onClick={confirmDelete} disabled={deleteConfirmText !== t('HAPUS')} className="btn-danger">
                {t('Hapus Transaksi')}
              </button>
            </div>
          </>
        )}
      </Dialog>

      <Alert
        isOpen={alert.isOpen}
        onClose={() => setAlert({ ...alert, isOpen: false })}
        title={alert.title}
        message={alert.message}
        type={alert.type}
      />
    </>
  );
}
