'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';
import Alert from '@/components/Alert';
import Link from 'next/link';
import { TransactionFormData, Product } from '@/types';
import { ArrowLeftIcon } from '@/components/Icons';
import { PageHeader } from '@/components/ui';
import { useLanguage } from '@/components/Language';
import { formatSgd } from '@/lib/format';

export default function NewTransactionPage() {
  const { t, tm } = useLanguage();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [showProductList, setShowProductList] = useState(false);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  }>({ isOpen: false, title: '', message: '', type: 'info' });

  const [formData, setFormData] = useState<TransactionFormData>({
    tanggal: new Date().toISOString().split('T')[0],
    sku: '',
    qty: '1',
    harga_jual_sgd: '',
    fee_rate: '2.9',
    fee_flat_sgd: '0.5',
    biaya_lain_sgd: '0',
    apply_gst: false,
    gst_rate: '0.09',
    pelanggan: '',
    metode_bayar: t('Tunai'),
    catatan: ''
  });

  // Calculate total price
  const calculateTotalPrice = () => {
    const qty = parseFloat(formData.qty) || 0;
    const price = parseFloat(formData.harga_jual_sgd) || 0;
    return (qty * price).toFixed(2);
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.product-dropdown-container')) {
        setShowProductList(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = products.filter(product =>
        product.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.kategori && product.kategori.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts(products.slice(0, 5)); // Show recent 5
    }
  }, [searchQuery, products]);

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

  const selectProduct = (product: Product) => {
    setSelectedProduct(product);
    setSearchQuery(product.nama);
    setShowProductList(false);
    
    // Prefill form data
    setFormData(prev => ({
      ...prev,
      sku: product.sku,
      harga_jual_sgd: product.default_harga_jual_sgd?.toString() || ''
    }));
    
    // Force blur to prevent focus issues
    setTimeout(() => {
      const input = document.getElementById('product') as HTMLInputElement;
      if (input) {
        input.blur();
      }
    }, 50);
  };

  const handleProductSearch = (value: string) => {
    setSearchQuery(value);
    setShowProductList(true);
    
    // If user types an SKU directly, try to find and select the product
    const directProduct = products.find(p => 
      p.sku.toLowerCase() === value.toLowerCase()
    );
    
    if (directProduct) {
      setSelectedProduct(directProduct);
      setFormData(prev => ({
        ...prev,
        sku: directProduct.sku,
        harga_jual_sgd: directProduct.default_harga_jual_sgd?.toString() || ''
      }));
    } else {
      // Clear selection if no direct match
      setSelectedProduct(null);
      setFormData(prev => ({
        ...prev,
        sku: value, // Allow manual SKU entry
        harga_jual_sgd: ''
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.sku || !formData.qty || !formData.harga_jual_sgd) {
      setAlert({
        isOpen: true,
        title: t('Data Tidak Lengkap'),
        message: t('SKU, Kuantitas, dan Harga Jual wajib diisi.'),
        type: 'warning'
      });
      return;
    }

    setLoading(true);

    try {
      const transactionData = {
        tanggal: formData.tanggal,
        sku: formData.sku,
        qty: parseInt(formData.qty),
        harga_jual_sgd: parseFloat(formData.harga_jual_sgd),
        // Use default values for removed fields
        fee_rate: 2.9,
        fee_flat_sgd: 0.5,
        biaya_lain_sgd: 0,
        apply_gst: false,
        gst_rate: 0.09,
        pelanggan: formData.pelanggan,
        metode_bayar: formData.metode_bayar,
        catatan: formData.catatan
      };

      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(transactionData),
      });

      const result = await response.json();

      if (result.success) {
        setAlert({
          isOpen: true,
          title: t('Berhasil'),
          message: t('Transaksi disimpan'),
          type: 'success'
        });
        setTimeout(() => {
          router.push('/transactions');
        }, 1500);
      } else {
        setAlert({
          isOpen: true,
          title: t('Gagal Menyimpan'),
          message: tm(result.error || 'Transaksi gagal disimpan.'),
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error saving transaction:', error);
      setAlert({
        isOpen: true,
        title: t('Gagal'),
        message: t('Transaksi gagal disimpan.'),
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  return (
    <div>
      <Navigation />

      <main className="page page-narrow">
        <Link href="/transactions" className="back-link">
          <ArrowLeftIcon className="h-4 w-4" />
          {t('Transaksi')}
        </Link>
        <PageHeader title={t('Transaksi Baru')} subtitle={t('Catat penjualan baru')} />

        <div className="card">
          <form onSubmit={handleSubmit}>
            {/* Basic Information */}
            <div className="form-section">
              <h2 className="section-title mb-5">{t('Informasi Dasar')}</h2>
              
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

                <div className="relative product-dropdown-container">
                  <label htmlFor="product" className="field-label">
                    {t('Produk|satu')} *
                  </label>
                  <input
                    type="text"
                    id="product"
                    autoComplete="off"
                    placeholder={t('Cari nama atau SKU')}
                    value={searchQuery}
                    onChange={(e) => handleProductSearch(e.target.value)}
                    onFocus={() => setShowProductList(true)}
                    className="input-field"
                    required
                  />
                  
                  {/* Product Dropdown */}
                  {showProductList && filteredProducts.length > 0 && (
                    <div className="suggestions">
                      {filteredProducts.map((product) => (
                        <button
                          key={product.sku}
                          type="button"
                          onClick={() => selectProduct(product)}
                          className="suggestion"
                        >
                          <span className="flex justify-between gap-3">
                            <span className="font-medium">{product.nama}</span>
                            {product.default_harga_jual_sgd && (
                              <span className="tabular-nums text-gray-600">{formatSgd(product.default_harga_jual_sgd)}</span>
                            )}
                          </span>
                          <span className="text-sm text-gray-500">{product.sku}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6">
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
            </div>

            {/* Pricing */}
            <div className="form-section">
              <h2 className="section-title mb-5">{t('Harga & Biaya')}</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="harga_jual_sgd" className="field-label">
                    {t('Harga Jual (SGD)')} *
                  </label>
                  <input
                    type="number"
                    id="harga_jual_sgd"
                    name="harga_jual_sgd"
                    value={formData.harga_jual_sgd}
                    onChange={handleInputChange}
                    className="input-field"
                    step="0.01"
                    placeholder="7.90"
                    required
                  />
                  <p className="field-help">{t('Otomatis terisi dari produk')}</p>
                </div>

                <div>
                  <span className="field-label">{t('Harga Total (SGD)')}</span>
                  <output htmlFor="qty harga_jual_sgd" className="input-field input-readonly font-semibold tabular-nums">
                    {formatSgd(calculateTotalPrice())}
                  </output>
                  <p className="field-help">{t('Kuantitas × Harga Jual')}</p>
                </div>
              </div>

            </div>

            {/* Customer Information */}
            <div className="form-section">
              <h2 className="section-title mb-5">{t('Informasi Pelanggan')}</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                    <option value="Tunai">{t('Tunai')}</option>
                    <option value="Kartu">{t('Kartu')}</option>
                    <option value="Transfer">Transfer</option>
                    <option value="E-Wallet">E-Wallet</option>
                  </select>
                </div>
              </div>

              <div className="mt-6">
                <label htmlFor="catatan" className="field-label">
                  {t('Catatan')}
                </label>
                <input
                  type="text"
                  id="catatan"
                  name="catatan"
                  value={formData.catatan}
                  onChange={handleInputChange}
                  className="input-field"
                  placeholder={t('Catatan tambahan (opsional)')}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    {t('Menyimpan...')}
                  </>
                ) : (
                  t('Simpan Transaksi')
                )}
              </button>
              <Link href="/transactions" className="btn-secondary">
                {t('Batal')}
              </Link>
            </div>
          </form>
        </div>
      </main>

      <Alert
        isOpen={alert.isOpen}
        onClose={() => setAlert(prev => ({ ...prev, isOpen: false }))}
        title={alert.title}
        message={alert.message}
        type={alert.type}
      />
    </div>
  );
}
