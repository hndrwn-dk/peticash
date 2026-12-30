'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import { Empty, Loading, PageHeader, Stats } from '@/components/ui';
import { saleCostIdr } from '@/lib/dashboard-summary';
import { useLanguage } from '@/components/Language';
import { formatIdr, formatSgd } from '@/lib/format';

interface BusinessReport {
  totalRevenue: number;
  totalTransactions: number;
  totalCapital: number;
  transactions: any[];
  products: any[];
  inventory: any[];
}

export default function ReportsPage() {
  const { t, units, formatDate } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<BusinessReport | null>(null);

  useEffect(() => {
    loadBusinessReport();
  }, []);

  const loadBusinessReport = async () => {
    setLoading(true);
    try {
      // Load all business data
      const [transactionsRes, productsRes, inventoryRes] = await Promise.all([
        fetch('/api/transactions'),
        fetch('/api/products'),
        fetch('/api/inventory')
      ]);

      const [transactionsData, productsData, inventoryData] = await Promise.all([
        transactionsRes.json(),
        productsRes.json(),
        inventoryRes.json()
      ]);

      if (transactionsData.success && productsData.success && inventoryData.success) {
        const transactions = transactionsData.data || [];
        const products = productsData.data || [];
        const inventory = inventoryData.data || [];

        // Calculate totals
        const totalRevenue = transactions.reduce((sum: number, t: any) => sum + (Number(t.pendapatan_sgd) || 0), 0);
        
        const totalCapital = transactions.reduce((sum: number, t: any) => sum + saleCostIdr(t, products), 0);

        const totalTransactions = transactions.length;

        setReport({
          totalRevenue,
          totalTransactions,
          totalCapital,
          transactions,
          products,
          inventory
        });
      }
    } catch (error) {
      console.error('Error loading business report:', error);
    } finally {
      setLoading(false);
    }
  };

  const getProductName = (sku: string) => {
    if (!report) return 'N/A';
    const product = report.products.find(p => p.sku === sku);
    return product ? product.nama : 'N/A';
  };

  const getProductStock = (sku: string) => {
    if (!report) return 0;
    return report.inventory
      .filter(item => item.sku === sku)
      .reduce((sum, item) => sum + (Number(item.current_stock) || 0), 0);
  };

  const getProductCapital = (sku: string) => {
    if (!report) return 0;
    return report.inventory
      .filter(item => item.sku === sku)
      .reduce((sum, item) => sum + (Number(item.current_stock) || 0) * (Number(item.default_modal_satuan_idr) || 0), 0);
  };

  const stockBadge = (stock: number) => (stock > 10 ? 'badge-good' : stock > 0 ? 'badge-warning' : 'badge-bad');

  const summary = report && {
    finance: [
      [t('Total Pendapatan (SGD)'), formatSgd(report.totalRevenue)],
      [t('Total Modal Dikeluarkan (IDR)'), formatIdr(report.totalCapital)],
      [t('Total Transaksi'), report.totalTransactions],
      [t('Rata-rata per Transaksi'), formatSgd(report.totalTransactions > 0 ? report.totalRevenue / report.totalTransactions : 0)],
    ],
    stock: [
      [t('Total Produk'), report.products.length],
      [t('Total Stok Tersisa'), units(report.products.reduce((sum, product) => sum + getProductStock(product.sku), 0))],
      [t('Total Modal di Stok (IDR)'), formatIdr(report.products.reduce((sum, product) => sum + getProductCapital(product.sku), 0))],
      [t('Produk dengan Stok Rendah'), report.products.filter((product) => getProductStock(product.sku) <= 5).length],
    ],
  };

  const summaryList = (rows: (string | number)[][]) => (
    <dl className="divide-y divide-gray-100">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-3">
          <dt className="text-gray-600">{label}</dt>
          <dd className="shrink-0 font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <>
      <Navigation />

      <main className="page">
        <PageHeader title={t('Laporan Bisnis')} subtitle={t('Ringkasan lengkap transaksi, pendapatan, dan stok produk')}>
          <Link href="/invoice" className="btn-secondary">{t('Laporan Bulanan')}</Link>
        </PageHeader>

        {loading ? (
          <div className="card"><Loading label={t('Memuat data laporan...')} /></div>
        ) : report && summary ? (
          <div className="space-y-4">
            <Stats
              items={[
                { label: t('Total Pendapatan (SGD)'), value: formatSgd(report.totalRevenue) },
                { label: t('Total Modal (IDR)'), value: formatIdr(report.totalCapital) },
                { label: t('Total Transaksi'), value: report.totalTransactions },
              ]}
            />

            <section className="card">
              <h2 className="section-title mb-5">{t('Transaksi Terbaru')}</h2>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('Produk|satu')}</th>
                    <th className="hidden sm:table-cell">{t('Tanggal')}</th>
                    <th className="num">{t('Jumlah')}</th>
                    <th className="num">{t('Pendapatan (SGD)')}</th>
                    <th className="num hidden sm:table-cell">{t('Modal (IDR)')}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.transactions.slice(0, 10).map((transaction, index) => (
                    <tr key={transaction.id ?? index}>
                      <td>
                        <div className="font-medium">{getProductName(transaction.sku)}</div>
                        <div className="text-gray-500 sm:hidden">{formatDate(transaction.tanggal)}</div>
                      </td>
                      <td className="hidden whitespace-nowrap text-gray-600 sm:table-cell">{formatDate(transaction.tanggal)}</td>
                      <td className="num">{transaction.qty || 0}</td>
                      <td className="num">{formatSgd(transaction.pendapatan_sgd)}</td>
                      <td className="num hidden sm:table-cell">{formatIdr(saleCostIdr(transaction, report.products))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="card">
              <h2 className="section-title mb-5">{t('Stok Produk & Modal')}</h2>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('Produk|satu')}</th>
                    <th className="hidden md:table-cell">{t('Kategori')}</th>
                    <th>{t('Stok Tersisa')}</th>
                    <th className="num hidden sm:table-cell">{t('Modal per Unit (IDR)')}</th>
                    <th className="num">{t('Total Modal (IDR)')}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.products.map((product) => {
                    const stock = getProductStock(product.sku);
                    return (
                      <tr key={product.sku}>
                        <td className="font-medium">{product.nama}</td>
                        <td className="hidden text-gray-600 md:table-cell">{product.kategori || '-'}</td>
                        <td><span className={`badge whitespace-nowrap ${stockBadge(stock)}`}>{units(stock)}</span></td>
                        <td className="num hidden sm:table-cell">{formatIdr(product.default_modal_satuan_idr)}</td>
                        <td className="num font-medium">{formatIdr(getProductCapital(product.sku))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
              <section className="card">
                <h2 className="section-title mb-3">{t('Ringkasan Keuangan')}</h2>
                {summaryList(summary.finance)}
              </section>
              <section className="card">
                <h2 className="section-title mb-3">{t('Ringkasan Stok')}</h2>
                {summaryList(summary.stock)}
              </section>
            </div>
          </div>
        ) : (
          <div className="card">
            <Empty title={t('Laporan tidak dapat dimuat')}>
              <button type="button" onClick={loadBusinessReport} className="btn-secondary mt-3">{t('Coba lagi')}</button>
            </Empty>
          </div>
        )}
      </main>
    </>
  );
}
