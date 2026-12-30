'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';
import Alert from '@/components/Alert';
import Link from 'next/link';
import { ProductFormData } from '@/types';
import { ArrowLeftIcon } from '@/components/Icons';
import { useLanguage } from '@/components/Language';
import { PageHeader } from '@/components/ui';

export default function NewProductPage() {
  const { t, tm } = useLanguage();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  }>({ isOpen: false, title: '', message: '', type: 'info' });
  const [formData, setFormData] = useState<ProductFormData>({
    sku: '',
    nama: '',
    default_modal_satuan_idr: '',
    default_harga_jual_sgd: '',
    kategori: '',
    barcode: ''
  });
  const [categories, setCategories] = useState<string[]>([]);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [categorySearchTerm, setCategorySearchTerm] = useState('');

  useEffect(() => {
    fetchCategories();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.category-dropdown')) {
        setShowCategoryDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      const result = await response.json();
      if (result.success) {
        setCategories(result.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const filteredCategories = categories.filter(category =>
    category.toLowerCase().includes(categorySearchTerm.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.sku || !formData.nama) {
      setAlert({
        isOpen: true,
        title: t('Data Tidak Lengkap'),
        message: t('SKU dan Nama Produk wajib diisi.'),
        type: 'warning'
      });
      return;
    }

    setLoading(true);

    try {
      const productData = {
        sku: formData.sku.toUpperCase(),
        nama: formData.nama,
        kategori: formData.kategori,
        barcode: formData.barcode,
        default_modal_satuan_idr: formData.default_modal_satuan_idr ? parseInt(formData.default_modal_satuan_idr) : null,
        default_harga_jual_sgd: formData.default_harga_jual_sgd ? parseFloat(formData.default_harga_jual_sgd) : null
      };

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      const result = await response.json();

      if (result.success) {
        setAlert({
          isOpen: true,
          title: t('Berhasil'),
          message: t('Produk disimpan'),
          type: 'success'
        });
        setTimeout(() => {
          router.push('/products');
        }, 1500);
      } else {
        setAlert({
          isOpen: true,
          title: t('Gagal Menyimpan'),
          message: tm(result.error || 'Gagal menyimpan produk.'),
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error saving product:', error);
      setAlert({
        isOpen: true,
        title: t('Gagal'),
        message: t('Gagal menyimpan produk.'),
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div>
      <Navigation />

      <main className="page page-narrow">
        <Link href="/products" className="back-link">
          <ArrowLeftIcon className="h-4 w-4" />
          {t('Produk')}
        </Link>
        <PageHeader title={t('Tambah Produk Baru')} subtitle={t('Buat produk baru dalam katalog Anda')} />

        <div className="card">
          <form onSubmit={handleSubmit}>
            {/* Required Fields */}
            <div className="form-section">
              <h2 className="section-title mb-5">{t('Informasi Wajib')}</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                    placeholder={t('mis. KOPI-ARABICA-250G')}
                    required
                  />
                  <p className="field-help">{t('Pengenal unik produk')}</p>
                </div>

                <div>
                  <label htmlFor="nama" className="field-label">
                    {t('Nama Produk')} *
                  </label>
                  <input
                    type="text"
                    id="nama"
                    name="nama"
                    value={formData.nama}
                    onChange={handleInputChange}
                    className="input-field"
                    placeholder={t('mis. Kopi Arabica 250g')}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Optional Fields */}
            <div className="form-section">
              <h2 className="section-title mb-5">{t('Informasi Harga')}</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="default_modal_satuan_idr" className="field-label">
                    {t('Modal per Unit (IDR)')}
                  </label>
                  <input
                    type="number"
                    id="default_modal_satuan_idr"
                    name="default_modal_satuan_idr"
                    value={formData.default_modal_satuan_idr}
                    onChange={handleInputChange}
                    className="input-field"
                    placeholder="45000"
                    min="0"
                  />
                  <p className="field-help">{t('Harga modal dalam Rupiah Indonesia')}</p>
                </div>

                <div>
                  <label htmlFor="default_harga_jual_sgd" className="field-label">
                    {t('Harga Jual (SGD)')}
                  </label>
                  <input
                    type="number"
                    id="default_harga_jual_sgd"
                    name="default_harga_jual_sgd"
                    value={formData.default_harga_jual_sgd}
                    onChange={handleInputChange}
                    className="input-field"
                    placeholder="7.90"
                    min="0"
                    step="0.01"
                  />
                  <p className="field-help">{t('Harga jual dalam Dolar Singapura')}</p>
                </div>
              </div>
            </div>

            {/* Additional Information */}
            <div className="form-section">
              <h2 className="section-title mb-5">{t('Informasi Tambahan')}</h2>
              
              <div className="grid grid-cols-1 gap-5">
                <div className="category-dropdown relative">
                  <label htmlFor="kategori" className="field-label">{t('Kategori')}</label>
                  <input
                    type="text"
                    id="kategori"
                    name="kategori"
                    autoComplete="off"
                    value={categorySearchTerm}
                    onChange={(e) => {
                      setCategorySearchTerm(e.target.value);
                      setFormData(prev => ({ ...prev, kategori: e.target.value }));
                      setShowCategoryDropdown(true);
                    }}
                    onFocus={() => setShowCategoryDropdown(true)}
                    className="input-field"
                    placeholder={t('Pilih atau ketik kategori baru')}
                  />
                  {showCategoryDropdown && filteredCategories.length > 0 && (
                    <div className="suggestions">
                      {filteredCategories.map((category) => (
                        <button
                          key={category}
                          type="button"
                          className="suggestion"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, kategori: category }));
                            setCategorySearchTerm(category);
                            setShowCategoryDropdown(false);
                          }}
                        >
                          {category}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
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
                  t('Simpan Produk')
                )}
              </button>
              <Link href="/products" className="btn-secondary">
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
