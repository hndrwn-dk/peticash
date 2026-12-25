'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import Alert from '@/components/Alert';
import { Product } from '@/types';
import { formatDate } from '@/lib/invoice-print';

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
        title: 'Data Tidak Lengkap',
        message: 'SKU dan lokasi toko wajib diisi.',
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
          title: 'Berhasil',
          message: result.message,
          type: 'success'
        });
        setFormData({ sku: '', store_location: '', current_stock: 0, notes: '' });
        setShowAddForm(false);
        setEditingItem(null);
        loadInventory();
      } else {
        setAlert({
          isOpen: true,
          title: 'Gagal',
          message: result.error || 'Gagal menyimpan stok.',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error saving inventory:', error);
      setAlert({
        isOpen: true,
        title: 'Error',
        message: 'Gagal menyimpan stok.',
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
          title: 'Berhasil',
          message: 'Stok berhasil dihapus.',
          type: 'success'
        });
        loadInventory();
      } else {
        setAlert({
          isOpen: true,
          title: 'Error',
          message: data.error || 'Gagal menghapus stok.',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error deleting inventory:', error);
      setAlert({
        isOpen: true,
        title: 'Error',
        message: 'Gagal menghapus stok.',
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

  const formatCurrency = (amount: number) => {
    return `Rp ${amount.toLocaleString('id-ID')}`;
  };

  const getTotalValue = () => {
    return inventory.reduce((sum, item) => {
      const value = (item.current_stock || 0) * (item.default_modal_satuan_idr || 0);
      return sum + value;
    }, 0);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Stock Opname</h1>
            <p className="text-gray-600">Kelola inventori barang di berbagai lokasi</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 mt-4 sm:mt-0">
            <button
              onClick={() => setShowAddForm(true)}
              className="btn-primary flex items-center justify-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Tambah Stok
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="card mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-2">
                Filter Lokasi
              </label>
              <select
                id="location"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="input-field"
              >
                {locations.map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Summary */}
        {!loading && inventory.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="text-sm font-medium text-gray-600">Total Item</div>
              <div className="text-2xl font-bold text-gray-900">{inventory.length}</div>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="text-sm font-medium text-gray-600">Total Stok</div>
              <div className="text-2xl font-bold text-gray-900">
                {inventory.reduce((sum, item) => sum + (item.current_stock || 0), 0)}
              </div>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="text-sm font-medium text-gray-600">Total Nilai (IDR)</div>
              <div className="text-2xl font-bold text-gray-900">
                {formatCurrency(getTotalValue())}
              </div>
            </div>
          </div>
        )}

        {/* Add/Edit Form */}
        {showAddForm && (
          <div className="card mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingItem ? 'Edit Stok' : 'Tambah Stok Baru'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sku" className="block text-sm font-medium text-gray-700 mb-2">
                    Produk *
                  </label>
                  <div className="flex gap-2">
                    <select
                      id="sku"
                      value={formData.sku}
                      onChange={(e) => handleProductChange(e.target.value)}
                      className="input-field flex-1"
                      required
                    >
                      <option value="">Pilih Produk</option>
                      {products.map(product => (
                        <option key={product.sku} value={product.sku}>
                          {product.nama} ({product.sku})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={refreshProducts}
                      className="btn-secondary flex items-center px-3 py-2 text-sm"
                      title="Refresh Daftar Produk"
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
                      className="btn-secondary flex items-center px-3 py-2 text-sm"
                      title="Tambah Produk Baru"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Baru
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Tidak menemukan produk? Klik "Baru" untuk menambah produk baru.
                  </p>
                </div>

                <div>
                  <label htmlFor="store_location" className="block text-sm font-medium text-gray-700 mb-2">
                    Lokasi Toko *
                  </label>
                  <select
                    id="store_location"
                    value={formData.store_location}
                    onChange={(e) => setFormData(prev => ({ ...prev, store_location: e.target.value }))}
                    className="input-field"
                    required
                  >
                    <option value="">Pilih Lokasi</option>
                    {locations.filter(loc => loc !== 'All').map(location => (
                      <option key={location} value={location}>{location}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="current_stock" className="block text-sm font-medium text-gray-700 mb-2">
                    Jumlah Stok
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
                  <label htmlFor="modal_per_unit" className="block text-sm font-medium text-gray-700 mb-2">
                    Modal per Unit (IDR)
                  </label>
                  <input
                    type="text"
                    id="modal_per_unit"
                    value={selectedProduct ? formatCurrency(selectedProduct.default_modal_satuan_idr || 0) : 'Pilih produk terlebih dahulu'}
                    className="input-field bg-gray-100 cursor-not-allowed"
                    readOnly
                    disabled
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Edit di <a href="/products/new" target="_blank" className="text-blue-600 hover:underline">Tambah Produk Baru</a> atau <a href={`/products/${selectedProduct?.sku}/edit`} target="_blank" className="text-blue-600 hover:underline">Edit Produk</a>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="total_nilai" className="block text-sm font-medium text-gray-700 mb-2">
                    Total Nilai (IDR)
                  </label>
                  <input
                    type="text"
                    id="total_nilai"
                    value={formatCurrency(calculateTotalValue())}
                    className="input-field bg-gray-100 cursor-not-allowed font-semibold text-lg"
                    readOnly
                    disabled
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Modal per Unit × Jumlah Stok
                  </p>
                </div>

                <div>
                  <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
                    Catatan
                  </label>
                  <input
                    type="text"
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    className="input-field"
                    placeholder="Catatan tambahan..."
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="btn-secondary"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  {editingItem ? 'Update Stok' : 'Simpan Stok'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Inventory List */}
        <div className="card">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading inventory...</p>
            </div>
          ) : inventory.length === 0 ? (
            <div className="text-center py-8">
              <h3 className="text-lg font-medium text-gray-900 mb-2">No inventory found</h3>
              <p className="text-gray-600 mb-4">
                {selectedLocation === 'All' 
                  ? 'No inventory records found'
                  : `No inventory found for ${selectedLocation}`
                }
              </p>
              <button
                onClick={() => setShowAddForm(true)}
                className="btn-primary"
              >
                Add Inventory
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Produk
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Lokasi
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Stok
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nilai (IDR)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Terakhir Dihitung
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {inventory.map((item) => (
                    <tr key={`${item.sku}-${item.store_location}`} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{item.product_name}</div>
                          <div className="text-sm text-gray-500">{item.sku}</div>
                          {item.kategori && (
                            <div className="text-xs text-gray-400">{item.kategori}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {item.store_location}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {item.current_stock}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatCurrency((item.current_stock || 0) * (item.default_modal_satuan_idr || 0))}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(item.last_counted_date) || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleEdit(item)}
                            className="text-blue-600 hover:text-blue-900 p-1 rounded"
                            title="Edit Stock"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className="text-red-600 hover:text-red-900 p-1 rounded"
                            title="Delete Stock"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <Alert
        isOpen={alert.isOpen}
        onClose={() => setAlert(prev => ({ ...prev, isOpen: false }))}
        title={alert.title}
        message={alert.message}
        type={alert.type}
      />

      {/* Delete Confirmation Modal */}
      {deleteConfirm.isOpen && deleteConfirm.item && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-medium text-gray-900">
                  Konfirmasi Hapus
                </h3>
              </div>
            </div>
            <div className="mb-6">
              <p className="text-sm text-gray-500">
                Apakah Anda yakin ingin menghapus stok <strong>"{deleteConfirm.item.product_name}"</strong> di lokasi <strong>"{deleteConfirm.item.store_location}"</strong>?
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={cancelDelete}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Batal
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
