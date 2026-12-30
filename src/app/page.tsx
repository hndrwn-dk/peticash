'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { DashboardStats, Transaction, Product } from '@/types';
import { AddIcon } from '@/components/Icons';
import Navigation from '@/components/Navigation';
import { BarList, MonthlyColumns } from '@/components/Charts';
import { Empty, Loading, PageHeader, Segmented, Stats } from '@/components/ui';
import { summarizeDashboard } from '@/lib/dashboard-summary';
import { useLanguage } from '@/components/Language';
import { formatIdr, formatSgd } from '@/lib/format';
import { currentPeriod } from '@/lib/report-years';

type Months = 1 | 3 | 6;
type StockFilter = 'category' | 'location' | 'combined';

interface ChartData {
  labels: string[];
  revenue: number[];
  paymentMethods: Record<string, number>;
  orderTypes: Record<string, number>;
  stockLevels: Record<string, number>;
  stockByLocation: Record<string, Record<string, number>>;
  stockByProductLocation: Record<string, number>;
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function stockBy(filter: StockFilter, data: ChartData): Record<string, number> {
  if (filter === 'category') return data.stockLevels;
  if (filter === 'combined') return data.stockByProductLocation;
  return Object.fromEntries(
    Object.entries(data.stockByLocation).map(([location, categories]) => [location, sum(Object.values(categories))])
  );
}

function paymentShares(counts: Record<string, number>): Record<string, number> {
  const total = sum(Object.values(counts));
  return Object.fromEntries(Object.entries(counts).map(([method, count]) => [method, Math.round((count / total) * 100)]));
}

// Entries that end up with the same label are added together
const translateKeys = (data: Record<string, number>, tm: (key: string) => string) =>
  Object.entries(data).reduce<Record<string, number>>((result, [key, value]) => {
    result[tm(key)] = (result[tm(key)] ?? 0) + value;
    return result;
  }, {});

export default function HomePage() {
  const { t, tm, units, formatDate, formatMonthLabel } = useLanguage();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [chartTimeRange, setChartTimeRange] = useState<Months>(3);
  const [stockFilter, setStockFilter] = useState<StockFilter>('category');
  const [dbStatus, setDbStatus] = useState<any>(null);
  const latestChartRequest = useRef(0);

  useEffect(() => {
    loadDashboardData();
    loadChartData(chartTimeRange);
    checkDbStatus();
  }, []);

  const checkDbStatus = async () => {
    try {
      const response = await fetch('/api/db-status');
      const data = await response.json();
      if (data.success) {
        setDbStatus(data.data);
      }
    } catch (error) {
      console.error('Error checking DB status:', error);
    }
  };

  const loadChartData = async (months: Months) => {
    // Only the newest request may update the charts, however the answers arrive
    const request = ++latestChartRequest.current;
    setChartsLoading(true);
    let next: ChartData | null = null;
    try {
      const response = await fetch(`/api/dashboard/stats?months=${months}&t=${Date.now()}`);
      const data = await response.json();
      if (data.success) next = data.data;
    } catch (error) {
      console.error('Error loading chart data:', error);
    }
    if (request !== latestChartRequest.current) return;
    setChartData(next);
    setChartsLoading(false);
  };

  const handleTimeRangeChange = (months: Months) => {
    setChartTimeRange(months);
    loadChartData(months);
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      const [productsRes, transactionsRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/transactions')
      ]);

      const productsData = await productsRes.json();
      const transactionsData = await transactionsRes.json();

      const products: Product[] = productsData.success ? productsData.data : [];
      const transactions: Transaction[] = transactionsData.success ? transactionsData.data : [];

      setStats(summarizeDashboard(products, transactions, currentPeriod()));
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navigation />

      <main className="page">
        <PageHeader title="Dashboard" subtitle={t('Pembukuan penjualan retail dengan modal IDR dan penjualan SGD')}>
          <Link href="/products/new" className="btn-secondary">{t('Tambah Produk')}</Link>
          <Link href="/transactions/new" className="btn-primary">
            <AddIcon className="h-4 w-4" />
            {t('Transaksi Baru')}
          </Link>
        </PageHeader>

        {dbStatus?.is_ephemeral && (
          <p role="alert" className="mb-6 rounded-2xl bg-yellow-100 px-5 py-4 text-sm text-yellow-900">
            <strong>{t('Data bisa hilang.')}</strong> {tm(dbStatus.warning)} {t('Gunakan database permanen untuk pemakaian sehari-hari.')}
          </p>
        )}

        <Stats
          lead
          loading={loading}
          items={[
            { label: t('Total Pendapatan (SGD)'), value: formatSgd(stats?.total_revenue_sgd) },
            { label: t('Total Modal (IDR)'), value: formatIdr(stats?.total_modal_idr) },
            { label: t('Total Transaksi'), value: stats?.total_transactions ?? 0 },
            { label: t('Total Produk'), value: stats?.total_products ?? 0 },
          ]}
        />

        <div className="mb-4 mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="section-title">{t('Tren Bisnis')}</h2>
          <Segmented
            label={t('Rentang waktu')}
            value={chartTimeRange}
            onChange={handleTimeRangeChange}
            options={[
              { value: 1, label: t('1 Bulan') },
              { value: 3, label: t('3 Bulan') },
              { value: 6, label: t('6 Bulan') },
            ]}
          />
        </div>

        {chartData ? (
          <div aria-busy={chartsLoading} className={`grid gap-4 transition-opacity lg:grid-cols-2 ${chartsLoading ? 'opacity-60' : ''}`}>
            <section className="card">
              <h3 className="mb-5 font-semibold">{t('Pendapatan (SGD)')}</h3>
              <MonthlyColumns
                labels={chartData.labels.map(formatMonthLabel)}
                values={chartData.revenue}
                format={formatSgd}
                empty={t('Belum ada penjualan pada rentang ini.')}
              />
            </section>

            <section className="card">
              <h3 className="mb-5 font-semibold">{t('Penjualan per Kategori (SGD)')}</h3>
              <BarList data={chartData.orderTypes} format={formatSgd} empty={t('Belum ada penjualan pada rentang ini.')} />
            </section>

            <section className="card">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="font-semibold">{t('Stok Produk')}</h3>
                <Segmented
                  label={t('Kelompokkan stok')}
                  value={stockFilter}
                  onChange={setStockFilter}
                  options={[
                    { value: 'category', label: t('Kategori') },
                    { value: 'location', label: t('Lokasi') },
                    { value: 'combined', label: t('Detail') },
                  ]}
                />
              </div>
              <BarList data={stockBy(stockFilter, chartData)} format={units} empty={t('Belum ada stok.')} />
            </section>

            <section className="card">
              <h3 className="mb-5 font-semibold">{t('Metode Pembayaran')}</h3>
              <BarList
                data={translateKeys(paymentShares(chartData.paymentMethods), tm)}
                format={(value) => `${value}%`}
                empty={t('Belum ada pembayaran pada rentang ini.')}
              />
            </section>
          </div>
        ) : chartsLoading ? (
          <div className="card"><Loading label={t('Memuat data grafik...')} /></div>
        ) : (
          <div className="card">
            <Empty title={t('Grafik tidak dapat dimuat')}>
              <button type="button" onClick={() => loadChartData(chartTimeRange)} className="btn-secondary mt-3">{t('Coba lagi')}</button>
            </Empty>
          </div>
        )}

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <section className="card">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 className="section-title">{t('Transaksi Terbaru')}</h2>
              <Link href="/transactions" className="link">{t('Lihat semua')}</Link>
            </div>
            {loading ? (
              <Loading label={t('Memuat transaksi...')} />
            ) : stats?.recent_transactions?.length ? (
              <ul className="divide-y divide-gray-100">
                {stats.recent_transactions.map((tx, index) => (
                  <li key={tx.id ?? index} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{tx.sku}</p>
                      <p className="text-sm text-gray-500">{formatDate(tx.tanggal)} · {units(tx.qty)}</p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-medium">{formatSgd(tx.pendapatan_sgd)}</p>
                      <p className="text-sm text-gray-500">{formatIdr(tx.modal_total_IDR)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title={t('Belum ada transaksi')}>{t('Penjualan yang Anda catat muncul di sini.')}</Empty>
            )}
          </section>

          <section className="card">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 className="section-title">{t('Produk Terlaris (Bulan Ini)')}</h2>
              <Link href="/reports" className="link">{t('Lihat laporan')}</Link>
            </div>
            {loading ? (
              <Loading label={t('Memuat produk...')} />
            ) : stats?.top_products?.length ? (
              <ol className="divide-y divide-gray-100">
                {stats.top_products.map((product, index) => (
                  <li key={product.sku} className="flex items-center gap-4 py-3">
                    <span className="w-4 shrink-0 text-center font-semibold tabular-nums text-gray-500">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{product.nama}</p>
                      <p className="truncate text-sm text-gray-500">{product.sku}</p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-medium">{formatSgd(product.revenue)}</p>
                      <p className="text-sm text-gray-500">{units(product.qty_sold)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <Empty title={t('Belum ada penjualan bulan ini')} />
            )}
          </section>
        </div>
      </main>
    </>
  );
}
