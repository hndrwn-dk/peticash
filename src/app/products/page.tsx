'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import { Product } from '@/types';
import { AddIcon } from '@/components/Icons';
import { Empty, Loading, PageHeader } from '@/components/ui';
import { useLanguage } from '@/components/Language';
import { formatIdr, formatSgd } from '@/lib/format';
import { productEditPath } from '@/lib/product-paths';

export default function ProductsPage() {
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);

  useEffect(() => {
    loadProducts();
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
      setFilteredProducts(products);
    }
  }, [searchQuery, products]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/products');
      const data = await response.json();
      
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navigation />

      <main className="page">
        <PageHeader title={t('Produk')} subtitle={t('Kelola katalog produk Anda')}>
          <Link href="/products/new" className="btn-primary">
            <AddIcon className="h-4 w-4" />
            {t('Tambah Produk')}
          </Link>
        </PageHeader>

        <div className="mb-4">
          <label htmlFor="search" className="sr-only">{t('Cari produk')}</label>
          <input
            type="search"
            id="search"
            placeholder={t('Cari SKU, nama, atau kategori')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field"
          />
        </div>

        <div className="card">
          {loading ? (
            <Loading label={t('Memuat produk...')} />
          ) : filteredProducts.length === 0 ? (
            searchQuery ? (
              <Empty title={t('Produk tidak ditemukan')}>{t('Coba kata pencarian lain.')}</Empty>
            ) : (
              <Empty title={t('Belum ada produk')}>{t('Tambahkan produk pertama Anda untuk mulai mencatat penjualan.')}</Empty>
            )
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('Produk|satu')}</th>
                  <th className="hidden sm:table-cell">{t('Kategori')}</th>
                  <th className="num hidden sm:table-cell">{t('Modal (IDR)')}</th>
                  <th className="num">{t('Harga Jual (SGD)')}</th>
                  <th><span className="sr-only">{t('Aksi')}</span></th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.sku}>
                    <td>
                      <div className="font-medium">{product.nama}</div>
                      <div className="text-gray-500">{product.sku}</div>
                      <div className="text-gray-500 sm:hidden">
                        {product.default_modal_satuan_idr ? t('Modal {amount}', { amount: formatIdr(product.default_modal_satuan_idr) }) : ''}
                      </div>
                    </td>
                    <td className="hidden text-gray-600 sm:table-cell">{product.kategori || '-'}</td>
                    <td className="num hidden sm:table-cell">
                      {product.default_modal_satuan_idr ? formatIdr(product.default_modal_satuan_idr) : '-'}
                    </td>
                    <td className="num">
                      {product.default_harga_jual_sgd ? formatSgd(product.default_harga_jual_sgd) : '-'}
                    </td>
                    <td className="num">
                      <Link
                        href={productEditPath(product.sku)}
                        aria-label={`Edit ${product.nama}`}
                        className="link inline-flex min-h-[2.75rem] items-center px-2"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {!loading && products.length > 0 && (
          <p role="status" className="mt-4 text-center text-sm text-gray-500">
            {t('{shown} dari {total} produk', { shown: filteredProducts.length, total: products.length })}
          </p>
        )}
      </main>
    </>
  );
}
