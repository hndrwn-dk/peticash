'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/components/Language';
import { Transaction } from '@/types';

interface EditTransactionModalProps {
  transaction: Transaction;
  onSave: (transaction: Transaction) => void;
  onCancel: () => void;
}

export default function EditTransactionModal({ transaction, onSave, onCancel }: EditTransactionModalProps) {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    tanggal: transaction.tanggal ? transaction.tanggal.split('T')[0] : '',
    sku: transaction.sku || '',
    qty: transaction.qty?.toString() || '',
    modal_satuan_idr: transaction.modal_satuan_IDR?.toString() || '',
    harga_jual_sgd: transaction.harga_jual_sgd?.toString() || '',
    pelanggan: transaction.pelanggan || '',
    metode_bayar: transaction.metode_bayar || '',
    catatan: transaction.catatan || ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const updatedTransaction: Transaction = {
      ...transaction,
      tanggal: formData.tanggal,
      sku: formData.sku,
      qty: parseInt(formData.qty) || 0,
      modal_satuan_IDR: formData.modal_satuan_idr ? parseInt(formData.modal_satuan_idr) : undefined,
      harga_jual_sgd: parseFloat(formData.harga_jual_sgd) || 0,
      pelanggan: formData.pelanggan,
      metode_bayar: formData.metode_bayar,
      catatan: formData.catatan
    };

    onSave(updatedTransaction);
  };

  return (
    <>
      <h2 id="edit-title" className="dialog-title mb-6">{t('Edit Transaksi')}</h2>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="tanggal" className="field-label">
              {t('Tanggal')} *
            </label>
            <input
              type="date"
              id="tanggal"
              name="tanggal"
              value={formData.tanggal}
              onChange={handleInputChange}
              className="input-field"
              required
            />
          </div>

          <div>
            <label htmlFor="sku" className="field-label">
              SKU *
            </label>
            <input
              type="text"
              id="sku"
              name="sku"
              value={formData.sku}
              onChange={handleInputChange}
              className="input-field"
              placeholder="PRODUCT-SKU"
              required
            />
          </div>

          <div>
            <label htmlFor="qty" className="field-label">
              {t('Kuantitas')} *
            </label>
            <input
              type="number"
              id="qty"
              name="qty"
              value={formData.qty}
              onChange={handleInputChange}
              className="input-field"
              min="1"
              required
            />
          </div>

          <div>
            <label htmlFor="harga_jual_sgd" className="field-label">
              {t('Harga (SGD)')} *
            </label>
            <input
              type="number"
              id="harga_jual_sgd"
              name="harga_jual_sgd"
              value={formData.harga_jual_sgd}
              onChange={handleInputChange}
              className="input-field"
              step="0.01"
              min="0"
              required
            />
          </div>

          <div>
            <label htmlFor="modal_satuan_idr" className="field-label">
              {t('Modal per Unit (IDR)')}
            </label>
            <input
              type="number"
              id="modal_satuan_idr"
              name="modal_satuan_idr"
              value={formData.modal_satuan_idr}
              onChange={handleInputChange}
              className="input-field"
              min="0"
              placeholder={t('Opsional')}
            />
          </div>

          <div>
            <label htmlFor="metode_bayar" className="field-label">
              {t('Metode Pembayaran')}
            </label>
            <select
              id="metode_bayar"
              name="metode_bayar"
              value={formData.metode_bayar}
              onChange={handleInputChange}
              className="input-field"
            >
              <option value="">{t('Pilih metode pembayaran')}</option>
              <option value="Tunai">{t('Tunai')}</option>
              <option value="Kartu">{t('Kartu')}</option>
              <option value="Transfer">Transfer</option>
              <option value="E-Wallet">E-Wallet</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="pelanggan" className="field-label">
            {t('Pelanggan')}
          </label>
          <input
            type="text"
            id="pelanggan"
            name="pelanggan"
            value={formData.pelanggan}
            onChange={handleInputChange}
            className="input-field"
            placeholder={t('Nama pelanggan (opsional)')}
          />
        </div>

        <div>
          <label htmlFor="catatan" className="field-label">
            {t('Catatan')}
          </label>
          <textarea
            id="catatan"
            name="catatan"
            value={formData.catatan}
            onChange={handleInputChange}
            className="input-field"
            rows={3}
            placeholder={t('Catatan tambahan (opsional)')}
          />
        </div>

        <div className="dialog-actions">
          <button type="button" onClick={onCancel} className="btn-secondary">{t('Batal')}</button>
          <button type="submit" className="btn-primary">{t('Simpan Transaksi')}</button>
        </div>
      </form>
    </>
  );
}
