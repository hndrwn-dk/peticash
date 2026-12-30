'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import Alert from '@/components/Alert';
import { Empty, PageHeader, Segmented, Stats } from '@/components/ui';
import { useLanguage } from '@/components/Language';
import { buildInvoiceHtml, formatSgd, type InvoiceData, type InvoiceType } from '@/lib/invoice-print';
import { currentPeriod, reportYears } from '@/lib/report-years';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
] as const;

export default function InvoicePage() {
  const { lang, t, tm, formatDate } = useLanguage();
  const [invoiceType, setInvoiceType] = useState<InvoiceType>('customer');
  const [customerName, setCustomerName] = useState('');
  const [period, setPeriod] = useState(() => currentPeriod());
  const [loading, setLoading] = useState(false);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  const [customers, setCustomers] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  }>({ isOpen: false, title: '', message: '', type: 'info' });

  useEffect(() => {
    // Fetch customers from transactions
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const response = await fetch('/api/transactions');
      const result = await response.json();
      
      if (result.success) {
        // Extract unique customer names from transactions
        const customerNames = result.data
          .map((tx: any) => tx.pelanggan)
          .filter((name: string) => name && name.trim() !== '' && name !== "''")
          .map((name: string) => name.trim()) as string[];
        const uniqueCustomers = Array.from(new Set(customerNames)).sort();
        
        setCustomers(uniqueCustomers);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.customer-dropdown')) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const generateInvoice = async () => {
    if (invoiceType === 'customer' && !customerName.trim()) {
      setAlert({
        isOpen: true,
        title: t('Data Tidak Lengkap'),
        message: t('Nama pelanggan wajib diisi untuk invoice pelanggan.'),
        type: 'warning'
      });
      return;
    }

    if (invoiceType === 'financial' && !period) {
      setAlert({
        isOpen: true,
        title: t('Data Tidak Lengkap'),
        message: t('Periode wajib diisi untuk laporan keuangan.'),
        type: 'warning'
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: invoiceType,
          customer: customerName.trim(),
          period: period
        }),
      });

      const result = await response.json();

      if (result.success) {
        setInvoiceData(result.data);
        setAlert({
          isOpen: true,
          title: t('Berhasil'),
          message: invoiceType === 'customer' ? t('Invoice berhasil dibuat') : t('Laporan berhasil dibuat'),
          type: 'success'
        });
      } else {
        setAlert({
          isOpen: true,
          title: t('Gagal'),
          message: tm(result.error || 'Gagal membuat invoice.'),
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error generating invoice:', error);
      setAlert({
        isOpen: true,
        title: t('Gagal'),
        message: t('Gagal membuat invoice.'),
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const printInvoice = () => {
    if (!invoiceData) return;

    const printContent = buildInvoiceHtml(invoiceType, invoiceData, lang);
    
    // Open print dialog
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }
  };

  const changeType = (type: InvoiceType) => {
    setInvoiceType(type);
    setInvoiceData(null); // A preview belongs to the type it was made with
  };

  const isCustomer = invoiceType === 'customer';
  const [year, month] = period.split('-');

  return (
    <>
      <Navigation />

      <main className="page max-w-4xl">
        <PageHeader title={t('Invoice & Laporan')} subtitle={t('Buat invoice pelanggan dan laporan keuangan bulanan')} />

        <div className="card mb-6 space-y-5">
          <Segmented
            label={t('Tipe dokumen')}
            value={invoiceType}
            onChange={changeType}
            options={[
              { value: 'customer', label: t('Invoice Pelanggan') },
              { value: 'financial', label: t('Laporan Keuangan') },
            ]}
          />

          {isCustomer ? (
            <div className="customer-dropdown relative">
              <label htmlFor="customer" className="field-label">{t('Nama Pelanggan')}</label>
              <input
                type="text"
                id="customer"
                autoComplete="off"
                value={searchTerm}
                onChange={(e) => {
                  const typed = e.target.value;
                  setSearchTerm(typed);
                  setCustomerName(customers.find((name) => name.toLowerCase() === typed.trim().toLowerCase()) ?? '');
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                className="input-field"
                placeholder={t('Cari atau pilih pelanggan')}
                required
              />
              {showDropdown && (
                <div className="suggestions">
                  {filteredCustomers.length > 0 ? (
                    filteredCustomers.map((customer) => (
                      <button
                        key={customer}
                        type="button"
                        className="suggestion"
                        onClick={() => {
                          setCustomerName(customer);
                          setSearchTerm(customer);
                          setShowDropdown(false);
                        }}
                      >
                        {customer}
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-2.5 text-gray-500">
                      {searchTerm ? t('Tidak ada pelanggan yang cocok') : t('Belum ada pelanggan')}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="month" className="field-label">{t('Bulan')}</label>
                <select
                  id="month"
                  value={month}
                  onChange={(e) => {
                    setPeriod(`${year}-${e.target.value}`);
                    setInvoiceData(null);
                  }}
                  className="input-field"
                >
                  {MONTH_NAMES.map((name, index) => (
                    <option key={name} value={String(index + 1).padStart(2, '0')}>{t(name)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="year" className="field-label">{t('Tahun')}</label>
                <select
                  id="year"
                  value={year}
                  onChange={(e) => {
                    setPeriod(`${e.target.value}-${month}`);
                    setInvoiceData(null);
                  }}
                  className="input-field"
                >
                  {reportYears().map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button type="button" onClick={generateInvoice} disabled={loading} className="btn-primary">
            {loading && <span className="spinner" />}
            {loading ? t('Membuat...') : isCustomer ? t('Buat Invoice') : t('Buat Laporan')}
          </button>
        </div>

        {invoiceData && (
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="section-title">{isCustomer ? t('Pratinjau Invoice') : t('Pratinjau Laporan')}</h2>
              <button type="button" onClick={printInvoice} className="btn-secondary">{t('Cetak PDF')}</button>
            </div>

            <Stats
              items={[
                { label: t('Total (SGD)'), value: formatSgd(isCustomer ? invoiceData.totalAmount : invoiceData.totalRevenue) },
                { label: t('Total Transaksi'), value: isCustomer ? invoiceData.transactions.length : invoiceData.totalTransactions || 0 },
                ...(isCustomer
                  ? []
                  : [{ label: t('Total Unit'), value: invoiceData.transactions?.reduce((sum: number, tx: any) => sum + (tx.qty || 0), 0) || 0 }]),
              ]}
            />

            <div className="card">
              {invoiceData.transactions.length === 0 ? (
                <Empty title={t('Tidak ada penjualan pada pilihan ini')} />
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('Produk|satu')}</th>
                      <th className="hidden sm:table-cell">{t('Tanggal')}</th>
                      <th className="num">{t('Jumlah')}</th>
                      <th className="num hidden sm:table-cell">{t('Harga (SGD)')}</th>
                      <th className="num">{t('Total (SGD)')}</th>
                      {isCustomer && <th className="hidden sm:table-cell">{t('Pembayaran')}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceData.transactions.map((tx, index) => (
                      <tr key={index}>
                        <td>
                          <div className="font-medium">{tx.product_name || tx.sku}</div>
                          <div className="hidden text-gray-500 sm:block">{tx.sku}</div>
                          <div className="text-gray-500 sm:hidden">{formatDate(tx.tanggal)}</div>
                        </td>
                        <td className="hidden whitespace-nowrap text-gray-600 sm:table-cell">{formatDate(tx.tanggal)}</td>
                        <td className="num">{tx.qty}</td>
                        <td className="num hidden sm:table-cell">{formatSgd(tx.harga_jual_sgd)}</td>
                        <td className="num font-medium">{formatSgd(tx.pendapatan_sgd)}</td>
                        {isCustomer && <td className="hidden text-gray-600 sm:table-cell">{tm(tx.metode_bayar || '-')}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}
      </main>

      <Alert
        isOpen={alert.isOpen}
        onClose={() => setAlert(prev => ({ ...prev, isOpen: false }))}
        title={alert.title}
        message={alert.message}
        type={alert.type}
      />
    </>
  );
}
