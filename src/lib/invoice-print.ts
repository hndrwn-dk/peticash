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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Reads the calendar date from the text itself, so the time zone cannot shift the day.
// Anything that is not a date is returned unchanged.
export function formatDate(value: unknown): string {
  const text = String(value ?? '');
  const match = /^(\d{4})-(0[1-9]|1[0-2])-(\d{2})(T|$)/.exec(text);
  return match ? `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}` : text;
}

export function formatSgd(value: unknown): string {
  const amount = Number(value) || 0;
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Builds the standalone HTML document that the invoice page opens for printing
export function buildInvoiceHtml(invoiceType: InvoiceType, invoiceData: InvoiceData): string {
  return `
      <html>
        <head>
          <title>${invoiceType === 'customer' ? 'Customer Invoice' : 'Financial Report'}</title>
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
            <div class="company-tagline">Point of Sale System</div>
          </div>
          
          <div class="invoice-info">
            <div class="invoice-details">
              <h3>${invoiceType === 'customer' ? 'Customer Invoice' : 'Financial Report'}</h3>
              ${invoiceType === 'customer' ? `<p><strong>Customer:</strong> ${escapeHtml(invoiceData.customer)}</p>` : ''}
              ${invoiceType === 'financial' ? `<p><strong>Period:</strong> ${escapeHtml(invoiceData.period)}</p>` : ''}
              <p><strong>Generated:</strong> ${escapeHtml(new Date(invoiceData.generatedAt).toLocaleString())}</p>
            </div>
          </div>
          
          <div class="summary">
            <div class="summary-item">
              <h3>Total ${invoiceType === 'customer' ? 'Amount' : 'Pendapatan'} (SGD)</h3>
              <p>${escapeHtml(formatSgd(invoiceType === 'customer' ? invoiceData.totalAmount : invoiceData.totalRevenue))}</p>
            </div>
            <div class="summary-item">
              <h3>Total ${invoiceType === 'customer' ? 'Items' : 'Transactions'}</h3>
              <p>${escapeHtml(invoiceType === 'customer' ? invoiceData.transactions.length : invoiceData.totalTransactions || 0)}</p>
            </div>
            ${invoiceType === 'financial' ? `
            <div class="summary-item">
              <h3>Total Quantity</h3>
              <p>${escapeHtml(invoiceData.transactions?.reduce((sum: number, tx: any) => sum + (tx.qty || 0), 0) || 0)}</p>
            </div>
            ` : ''}
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Product</th>
                <th>SKU</th>
                <th>Qty</th>
                <th>Unit Price (SGD)</th>
                <th>Total (SGD)</th>
                ${invoiceType === 'customer' ? '<th>Payment Method</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${invoiceData.transactions.map(tx => `
                <tr>
                  <td>${escapeHtml(formatDate(tx.tanggal))}</td>
                  <td>${escapeHtml(tx.product_name || tx.sku)}</td>
                  <td>${escapeHtml(tx.sku)}</td>
                  <td class="text-center">${escapeHtml(tx.qty)}</td>
                  <td class="text-right">${escapeHtml(formatSgd(tx.harga_jual_sgd))}</td>
                  <td class="text-right">${escapeHtml(formatSgd(tx.pendapatan_sgd))}</td>
                  ${invoiceType === 'customer' ? `<td>${escapeHtml(tx.metode_bayar || '-')}</td>` : ''}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
}
