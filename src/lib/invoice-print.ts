import { translateMessage, type Lang } from './i18n.ts';

export type InvoiceType = 'customer' | 'financial';

export interface InvoiceData {
  customer?: string;
  period?: string;
  transactions: any[];
  totalAmount: number;
  totalCost: number;
  totalRevenue?: number;
  totalTransactions?: number;
  generatedAt: string;
}

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

// Every value placed in the template below goes through this, so it prints as plain text
function escapeHtml(value: unknown): string {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);
}

const MONTHS: Record<Lang, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
};

const PRINT_TEXT = {
  en: {
    invoice: 'Customer Invoice', report: 'Financial Report', tagline: 'Point of Sale System',
    customer: 'Customer', period: 'Period', generated: 'Generated', amount: 'Total Amount (SGD)', revenue: 'Total Revenue (SGD)',
    items: 'Total Items', transactions: 'Total Transactions', quantity: 'Total Quantity',
    date: 'Date', product: 'Product', qty: 'Qty', price: 'Unit Price (SGD)', total: 'Total (SGD)', payment: 'Payment Method',
  },
  id: {
    invoice: 'Invoice Pelanggan', report: 'Laporan Keuangan', tagline: 'Sistem Kasir',
    customer: 'Pelanggan', period: 'Periode', generated: 'Dibuat', amount: 'Total (SGD)', revenue: 'Total Pendapatan (SGD)',
    items: 'Total Item', transactions: 'Total Transaksi', quantity: 'Total Unit',
    date: 'Tanggal', product: 'Produk', qty: 'Jumlah', price: 'Harga Satuan (SGD)', total: 'Total (SGD)', payment: 'Metode Pembayaran',
  },
};

// Reads the calendar date from the text itself, so the time zone cannot shift the day.
// Anything that is not a date is returned unchanged.
export function formatDate(value: unknown, lang: Lang = 'en'): string {
  const text = String(value ?? '');
  const match = /^(\d{4})-(0[1-9]|1[0-2])-(\d{2})(T|$)/.exec(text);
  return match ? `${Number(match[3])} ${MONTHS[lang][Number(match[2]) - 1]} ${match[1]}` : text;
}

// Chart labels arrive as "Oct 2026"
export function formatMonthLabel(label: string, lang: Lang): string {
  const month = MONTHS.en.indexOf(label.slice(0, 3));
  return month < 0 ? label : MONTHS[lang][month] + label.slice(3);
}

export function formatSgd(value: unknown): string {
  const amount = Number(value) || 0;
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Builds the standalone HTML document that the invoice page opens for printing
export function buildInvoiceHtml(invoiceType: InvoiceType, invoiceData: InvoiceData, lang: Lang = 'en'): string {
  const text = PRINT_TEXT[lang];
  return `
      <html lang="${lang}">
        <head>
          <title>${invoiceType === 'customer' ? text.invoice : text.report}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              margin: 20px; 
              color: #333;
            }
            .header { 
              text-align: center; 
              margin-bottom: 30px; 
              border-bottom: 2px solid #e5e7eb; 
              padding-bottom: 20px; 
            }
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: #1f2937;
              margin-bottom: 5px;
            }
            .company-tagline {
              color: #6b7280;
              font-size: 14px;
            }
            .invoice-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 30px;
            }
            .invoice-details {
              background: #f9fafb;
              padding: 15px;
              border-radius: 8px;
            }
            .invoice-details h3 {
              margin: 0 0 10px 0;
              color: #374151;
              font-size: 16px;
            }
            .invoice-details p {
              margin: 5px 0;
              font-size: 14px;
              color: #6b7280;
            }
            .summary { 
              margin-bottom: 30px; 
              display: flex; 
              gap: 30px; 
            }
            .summary-item { 
              background: #f9fafb; 
              padding: 15px; 
              border-radius: 8px; 
              flex: 1;
            }
            .summary-item h3 { 
              margin: 0 0 5px 0; 
              color: #6b7280; 
              font-size: 14px; 
            }
            .summary-item p { 
              margin: 0; 
              font-size: 18px; 
              font-weight: bold; 
              color: #1f2937;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin-top: 20px; 
            }
            th, td { 
              border: 1px solid #e5e7eb; 
              padding: 12px 8px; 
              text-align: left; 
            }
            th { 
              background-color: #f9fafb; 
              font-weight: 600; 
              color: #374151;
            }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .total-row {
              background-color: #f9fafb;
              font-weight: bold;
            }
            @media print { 
              .no-print { display: none; } 
              body { margin: 0; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company-name">Peti Cash</div>
            <div class="company-tagline">${text.tagline}</div>
          </div>
          
          <div class="invoice-info">
            <div class="invoice-details">
              <h3>${invoiceType === 'customer' ? text.invoice : text.report}</h3>
              ${invoiceType === 'customer' ? `<p><strong>${text.customer}:</strong> ${escapeHtml(invoiceData.customer)}</p>` : ''}
              ${invoiceType === 'financial' ? `<p><strong>${text.period}:</strong> ${escapeHtml(invoiceData.period)}</p>` : ''}
              <p><strong>${text.generated}:</strong> ${escapeHtml(new Date(invoiceData.generatedAt).toLocaleString(lang === 'id' ? 'id-ID' : undefined))}</p>
            </div>
          </div>
          
          <div class="summary">
            <div class="summary-item">
              <h3>${invoiceType === 'customer' ? text.amount : text.revenue}</h3>
              <p>${escapeHtml(formatSgd(invoiceType === 'customer' ? invoiceData.totalAmount : invoiceData.totalRevenue))}</p>
            </div>
            <div class="summary-item">
              <h3>${invoiceType === 'customer' ? text.items : text.transactions}</h3>
              <p>${escapeHtml(invoiceType === 'customer' ? invoiceData.transactions.length : invoiceData.totalTransactions || 0)}</p>
            </div>
            ${invoiceType === 'financial' ? `
            <div class="summary-item">
              <h3>${text.quantity}</h3>
              <p>${escapeHtml(invoiceData.transactions?.reduce((sum: number, tx: any) => sum + (tx.qty || 0), 0) || 0)}</p>
            </div>
            ` : ''}
          </div>
          
          <table>
            <thead>
              <tr>
                <th>${text.date}</th>
                <th>${text.product}</th>
                <th>SKU</th>
                <th>${text.qty}</th>
                <th>${text.price}</th>
                <th>${text.total}</th>
                ${invoiceType === 'customer' ? `<th>${text.payment}</th>` : ''}
              </tr>
            </thead>
            <tbody>
              ${invoiceData.transactions.map(tx => `
                <tr>
                  <td>${escapeHtml(formatDate(tx.tanggal, lang))}</td>
                  <td>${escapeHtml(tx.product_name || tx.sku)}</td>
                  <td>${escapeHtml(tx.sku)}</td>
                  <td class="text-center">${escapeHtml(tx.qty)}</td>
                  <td class="text-right">${escapeHtml(formatSgd(tx.harga_jual_sgd))}</td>
                  <td class="text-right">${escapeHtml(formatSgd(tx.pendapatan_sgd))}</td>
                  ${invoiceType === 'customer' ? `<td>${escapeHtml(translateMessage(lang, tx.metode_bayar || '-'))}</td>` : ''}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
}
