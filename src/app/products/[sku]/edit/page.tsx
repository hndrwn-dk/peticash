'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Navigation from '@/components/Navigation';
import Alert from '@/components/Alert';
import Link from 'next/link';
import { useLanguage } from '@/components/Language';
import { Empty, Loading, PageHeader } from '@/components/ui';
import { ArrowLeftIcon } from '@/components/Icons';
import { ProductFormData, Product } from '@/types';
import { productApiPath, skuFromParam } from '@/lib/product-paths';

export default function EditProductPage() {
  const { t, tm } = useLanguage();
  const router = useRouter();
  const params = useParams();
  const sku = skuFromParam(params.sku as string);
  
  const [loading, setLoading] = useState(false);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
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

  useEffect(() => {
    if (sku) {
      loadProduct();
    }
  }, [sku]);

  const loadProduct = async () => {
    try {
      setLoadingProduct(true);
      const response = await fetch(`/api/products?q=${encodeURIComponent(sku)}`);
      const data = await response.json();
      
      if (data.success && data.data.length > 0) {
        const foundProduct = data.data.find((p: Product) => p.sku === sku);
        if (foundProduct) {
          setProduct(foundProduct);
          setFormData({
            sku: foundProduct.sku,
            nama: foundProduct.nama,
            default_modal_satuan_idr: foundProduct.default_modal_satuan_idr?.toString() || '',
            default_harga_jual_sgd: foundProduct.default_harga_jual_sgd?.toString() || '',
            kategori: foundProduct.kategori || '',
            barcode: foundProduct.barcode || ''
          });
        } else {
          setAlert({
            isOpen: true,
            title: t('Produk tidak ditemukan'),
            message: t('Tidak ada produk dengan SKU "{sku}".', { sku }),
            type: 'error'
          });
        }
      } else {
        setAlert({
          isOpen: true,
          title: t('Produk tidak ditemukan'),
          message: t('Tidak ada produk dengan SKU "{sku}".', { sku }),
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error loading product:', error);
      setAlert({
        isOpen: true,
        title: t('Gagal'),
        message: t('Gagal memuat data produk.'),
        type: 'error'
      });
    } finally {
      setLoadingProduct(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    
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
        nama: formData.nama,
        kategori: formData.kategori,
        barcode: formData.barcode,
        default_modal_satuan_idr: formData.default_modal_satuan_idr ? parseInt(formData.default_modal_satuan_idr) : null,
        default_harga_jual_sgd: formData.default_harga_jual_sgd ? parseFloat(formData.default_harga_jual_sgd) : null
      };

      const response = await fetch(productApiPath(product.sku), {
        method: 'PUT',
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

  const handleDelete = async () => {
    if (!product) return;

    try {
      setLoading(true);
      const response = await fetch(productApiPath(product.sku), {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        setAlert({
          isOpen: true,
          title: t('Berhasil'),
          message: t('Produk dihapus'),
          type: 'success'
        });
        setTimeout(() => {
          router.push('/products');
        }, 1500);
      } else {
        setAlert({
          isOpen: true,
          title: t('Gagal Menghapus'),
          message: tm(result.error || 'Gagal menghapus produk.'),
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      setAlert({
        isOpen: true,
        title: t('Gagal'),
        message: t('Gagal menghapus produk.'),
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

  if (loadingProduct) {
    return (
      <div>
        <Navigation />
        <main className="page page-narrow">
          <div className="card"><Loading label={t('Memuat data produk...')} /></div>
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div>
        <Navigation />
        <main className="page page-narrow">
          <div className="card">
            <Empty title={t('Produk tidak ditemukan')}>
              <p>{t('Tidak ada produk dengan SKU "{sku}".', { sku })}</p>
              <Link href="/products" className="btn-secondary mt-4">{t('Kembali ke Produk')}</Link>
            </Empty>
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

  return (
    <div>
      <Navigation />

      <main className="page page-narrow">
        <Link href="/products" className="back-link">
          <ArrowLeftIcon className="h-4 w-4" />
          {t('Produk')}
        </Link>
        <PageHeader title={t('Edit Produk')} subtitle={product.nama} />

        <div className="card">
          <form onSubmit={handleSubmit}>
            {/* Required Fields */}
            <div className="form-section">
              <h2 className="section-title mb-5">{t('Informasi Dasar')}</h2>
              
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
                    disabled
                    required
                  />
                  <p className="field-help">{t('SKU tidak dapat diubah')}</p>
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
                    {t('Modal Satuan Default (IDR)')}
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
                </div>

                <div>
                  <label htmlFor="default_harga_jual_sgd" className="field-label">
                    {t('Harga Jual Default (SGD)')}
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
                </div>
              </div>
            </div>

            {/* Additional Information */}
            <div className="form-section">
              <h2 className="section-title mb-5">{t('Informasi Tambahan')}</h2>
              
              <div className="grid grid-cols-1 gap-5">
                <div>
                  <label htmlFor="kategori" className="field-label">
                    {t('Kategori')}
                  </label>
                  <input
                    type="text"
                    id="kategori"
                    name="kategori"
                    value={formData.kategori}
                    onChange={handleInputChange}
                    className="input-field"
                    placeholder={t('mis. Kopi, Teh, Makanan')}
                  />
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
                  t('Simpan Perubahan')
                )}
              </button>
              <Link href="/products" className="btn-secondary">{t('Batal')}</Link>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                disabled={loading}
                className="btn-secondary text-red-700 sm:ml-auto"
              >
                {t('Hapus Produk')}
              </button>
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

      <Alert
        isOpen={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        title={t('Hapus produk ini?')}
        message={t('"{name}" akan dihapus dan tidak bisa dikembalikan.', { name: product.nama })}
        type="warning"
        confirmText={t('Hapus Produk')}
        cancelText={t('Batal')}
        onConfirm={handleDelete}
      />
    </div>
  );
}
