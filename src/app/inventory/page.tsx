'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import Alert from '@/components/Alert';
import { Product } from '@/types';
import Dialog from '@/components/Dialog';
import { AddIcon, DeleteIcon, EditIcon } from '@/components/Icons';
import { Empty, Loading, PageHeader, Stats } from '@/components/ui';
import { useLanguage } from '@/components/Language';
import { formatIdr } from '@/lib/format';
import { productEditPath } from '@/lib/product-paths';

interface InventoryItem {
  id: number;
  sku: string;
  store_location: string;
  current_stock: number;
  last_counted_date: string;
  notes: string;
  product_name: string;
  kategori: string;
  default_modal_satuan_idr: number;
}

export default function InventoryPage() {
  const { t, tm, formatDate } = useLanguage();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  }>({ isOpen: false, title: '', message: '', type: 'info' });

  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    item: InventoryItem | null;
  }>({ isOpen: false, item: null });

  const [formData, setFormData] = useState({
    sku: '',
    store_location: '',
    current_stock: 0,
    notes: ''
  });

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const locations = ['All', 'Ane', 'Endah', 'Lina', 'Nisa', 'Rini'];

  useEffect(() => {
    loadInventory();
    loadProducts();
  }, [selectedLocation]);

  const loadInventory = async () => {
    try {
      setLoading(true);
      const url = selectedLocation === 'All' 
        ? '/api/inventory' 
        : `/api/inventory?location=${encodeURIComponent(selectedLocation)}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.success) {
        setInventory(data.data);
      }
    } catch (error) {
      console.error('Error loading inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const response = await fetch('/api/products');
      const data = await response.json();
      
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const refreshProducts = () => {
    loadProducts();
  };

  const handleProductChange = (sku: string) => {
    const product = products.find(p => p.sku === sku);
    setSelectedProduct(product || null);
    setFormData(prev => ({ ...prev, sku }));
  };

  const calculateTotalValue = () => {
    if (!selectedProduct || !formData.current_stock) return 0;
    return (selectedProduct.default_modal_satuan_idr || 0) * formData.current_stock;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.sku || !formData.store_location) {
      setAlert({
        isOpen: true,
        title: t('Data Tidak Lengkap'),
        message: t('SKU dan lokasi toko wajib diisi.'),
        type: 'warning'
      });
      return;
    }

    try {
      const response = await fetch('/api/inventory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (result.success) {
        setAlert({
          isOpen: true,
          title: t('Berhasil'),
          message: t('Stok disimpan'),
          type: 'success'
        });
        setFormData({ sku: '', store_location: '', current_stock: 0, notes: '' });
        setShowAddForm(false);
        setEditingItem(null);
        loadInventory();
      } else {
        setAlert({
          isOpen: true,
          title: t('Gagal'),
          message: tm(result.error || 'Gagal menyimpan stok.'),
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error saving inventory:', error);
      setAlert({
        isOpen: true,
        title: t('Gagal'),
        message: t('Gagal menyimpan stok.'),
        type: 'error'
      });
    }
  };

  const handleDelete = (item: InventoryItem) => {
    setDeleteConfirm({ isOpen: true, item });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.item) return;

    try {
      const response = await fetch(`/api/inventory/${deleteConfirm.item.id}`, {
        method: 'DELETE',
      });
      
      const data = await response.json();
      
      if (data.success) {
        setAlert({
          isOpen: true,
          title: t('Berhasil'),
          message: t('Stok dihapus'),
          type: 'success'
        });
        loadInventory();
      } else {
        setAlert({
          isOpen: true,
          title: t('Gagal'),
          message: tm(data.error || 'Gagal menghapus stok.'),
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error deleting inventory:', error);
      setAlert({
        isOpen: true,
        title: t('Gagal'),
        message: t('Gagal menghapus stok.'),
        type: 'error'
      });
    } finally {
      setDeleteConfirm({ isOpen: false, item: null });
    }
  };

  const cancelDelete = () => {
    setDeleteConfirm({ isOpen: false, item: null });
  };

  const handleEdit = (item: InventoryItem) => {
    const product = products.find(p => p.sku === item.sku);
    setSelectedProduct(product || null);
    setEditingItem(item);
    setFormData({
      sku: item.sku,
      store_location: item.store_location,
      current_stock: item.current_stock,
      notes: item.notes || ''
    });
    setShowAddForm(true);
  };

  const handleCancel = () => {
    setShowAddForm(false);
    setEditingItem(null);
    setFormData({ sku: '', store_location: '', current_stock: 0, notes: '' });
    setSelectedProduct(null);
  };

  const getTotalValue = () => {
    return inventory.reduce((sum, item) => {
      const value = (item.current_stock || 0) * (item.default_modal_satuan_idr || 0);
      return sum + value;
    }, 0);
  };

  return (
    <>
      <Navigation />

      <main className="page">
        <PageHeader title={t('Stock Opname')} subtitle={t('Kelola inventori barang di berbagai lokasi')}>
          <button type="button" onClick={() => setShowAddForm(true)} className="btn-primary">
            <AddIcon className="h-4 w-4" />
            {t('Tambah Stok')}
          </button>
        </PageHeader>

        <div className="mb-4 sm:max-w-xs">
          <label htmlFor="location" className="field-label">{t('Lokasi')}</label>
          <select
            id="location"
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            className="input-field"
          >
            {locations.map(location => (
              <option key={location} value={location}>{location === 'All' ? t('Semua lokasi') : location}</option>
            ))}
          </select>
        </div>

        <Stats
          loading={loading}
          items={[
            { label: t('Total Nilai (IDR)'), value: formatIdr(getTotalValue()) },
            { label: t('Total Stok'), value: inventory.reduce((sum, item) => sum + (item.current_stock || 0), 0) },
            { label: t('Total Item'), value: inventory.length },
          ]}
        />

        <div className="card">
          {loading ? (
            <Loading label={t('Memuat stok...')} />
          ) : inventory.length === 0 ? (
            <Empty title={selectedLocation === 'All' ? t('Belum ada stok') : t('Belum ada stok di {location}', { location: selectedLocation })}>
              {t('Tambahkan jumlah barang untuk mulai menghitung.')}
            </Empty>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('Produk|satu')}</th>
                  <th className="hidden sm:table-cell">{t('Lokasi')}</th>
                  <th className="num">{t('Stok')}</th>
                  <th className="num hidden sm:table-cell">{t('Nilai (IDR)')}</th>
                  <th className="hidden lg:table-cell">{t('Terakhir Dihitung')}</th>
                  <th><span className="sr-only">{t('Aksi')}</span></th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((item) => (
                  <tr key={`${item.sku}-${item.store_location}`}>
                    <td>
                      <div className="font-medium">{item.product_name}</div>
                      <div className="text-gray-500">{item.sku}</div>
                      <div className="text-gray-500 sm:hidden">{item.store_location}</div>
                    </td>
                    <td className="hidden text-gray-600 sm:table-cell">{item.store_location}</td>
                    <td className="num font-medium">{item.current_stock}</td>
                    <td className="num hidden sm:table-cell">
                      {formatIdr((item.current_stock || 0) * (item.default_modal_satuan_idr || 0))}
                    </td>
                    <td className="hidden text-gray-600 lg:table-cell">{formatDate(item.last_counted_date) || '-'}</td>
                    <td className="num">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="icon-button"
                          title={t('Edit stok')}
                          aria-label={`${t('Edit stok')} ${item.product_name}, ${item.store_location}`}
                        >
                          <EditIcon className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="icon-button icon-button-danger"
                          title={t('Hapus stok')}
                          aria-label={`${t('Hapus stok')} ${item.product_name}, ${item.store_location}`}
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

      <Dialog open={showAddForm} onClose={handleCancel} labelledBy="stock-title" wide>
        <h2 id="stock-title" className="dialog-title mb-6">{editingItem ? t('Edit Stok') : t('Tambah Stok Baru')}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sku" className="field-label">
                {t('Produk|satu')} *
              </label>
              <div className="flex gap-2">
                <select
                  id="sku"
                  value={formData.sku}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="input-field min-w-0 flex-1"
                  required
                >
                  <option value="">{t('Pilih Produk')}</option>
                  {products.map(product => (
                    <option key={product.sku} value={product.sku}>
                      {product.nama} ({product.sku})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={refreshProducts}
                  className="btn-secondary px-4"
                  title={t('Muat ulang daftar produk')}
                  aria-label={t('Muat ulang daftar produk')}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const newWindow = window.open('/products/new', '_blank');
                    // Refresh products when the new window is closed
                    if (newWindow) {
                      const checkClosed = setInterval(() => {
                        if (newWindow.closed) {
                          clearInterval(checkClosed);
                          refreshProducts();
                        }
                      }, 1000);
                    }
                  }}
                  className="btn-secondary px-4"
                  title={t('Tambah Produk Baru')}
                >
                  {t('Baru')}
                </button>
              </div>
              <p className="field-help">
                {t('Tidak menemukan produk? Klik "Baru" untuk menambah produk baru.')}
              </p>
            </div>

            <div>
              <label htmlFor="store_location" className="field-label">
                {t('Lokasi Toko')} *
              </label>
              <select
                id="store_location"
                value={formData.store_location}
                onChange={(e) => setFormData(prev => ({ ...prev, store_location: e.target.value }))}
                className="input-field"
                required
              >
                <option value="">{t('Pilih Lokasi')}</option>
                {locations.filter(loc => loc !== 'All').map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="current_stock" className="field-label">
                {t('Jumlah Stok')}
              </label>
              <input
                type="number"
                id="current_stock"
                value={formData.current_stock || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, current_stock: parseInt(e.target.value) || 0 }))}
                className="input-field"
                min="0"
                required
              />
            </div>

            <div>
              <label htmlFor="modal_per_unit" className="field-label">
                {t('Modal per Unit (IDR)')}
              </label>
              <input
                type="text"
                id="modal_per_unit"
                value={selectedProduct ? formatIdr(selectedProduct.default_modal_satuan_idr || 0) : t('Pilih produk terlebih dahulu')}
                className="input-field"
                readOnly
                disabled
              />
              <p className="field-help">
                {selectedProduct ? (
                  <a href={productEditPath(selectedProduct.sku)} target="_blank" className="text-blue-700 hover:underline">
                    {t('Ubah modal di halaman produk')}
                  </a>
                ) : (
                  t('Diambil dari data produk')
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="total_nilai" className="field-label">
                {t('Total Nilai (IDR)')}
              </label>
              <input
                type="text"
                id="total_nilai"
                value={formatIdr(calculateTotalValue())}
                className="input-field font-semibold"
                readOnly
                disabled
              />
              <p className="field-help">
                {t('Modal per Unit × Jumlah Stok')}
              </p>
            </div>

            <div>
              <label htmlFor="notes" className="field-label">
                {t('Catatan')}
              </label>
              <input
                type="text"
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                className="input-field"
                placeholder={t('Catatan tambahan (opsional)')}
              />
            </div>
          </div>

          <div className="dialog-actions">
            <button
              type="button"
              onClick={handleCancel}
              className="btn-secondary"
            >
              {t('Batal')}
            </button>
            <button
              type="submit"
              className="btn-primary"
            >
              {editingItem ? t('Simpan Perubahan') : t('Simpan Stok')}
            </button>
          </div>
        </form>
      </Dialog>

      <Alert
        isOpen={alert.isOpen}
        onClose={() => setAlert(prev => ({ ...prev, isOpen: false }))}
        title={alert.title}
        message={alert.message}
        type={alert.type}
      />

      <Alert
        isOpen={deleteConfirm.isOpen}
        onClose={cancelDelete}
        title={t('Hapus stok ini?')}
        message={t('Stok "{name}" di lokasi {location} akan dihapus dan tidak bisa dikembalikan.', {
          name: deleteConfirm.item?.product_name ?? '',
          location: deleteConfirm.item?.store_location ?? '',
        })}
        type="warning"
        confirmText={t('Hapus Stok')}
        cancelText={t('Batal')}
        onConfirm={confirmDelete}
      />
    </>
  );
}
