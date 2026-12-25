import type { DashboardStats, Product, Transaction } from '@/types';

// Cost of one sale in IDR. A sale saved without a cost uses the default cost of its product.
export function saleCostIdr(sale: Transaction, products: Product[]): number {
  const saved = Number(sale.modal_total_IDR);
  if (saved) return saved;

  const unitCost =
    Number(sale.modal_satuan_IDR) ||
    Number(products.find((product) => product.sku === sale.sku)?.default_modal_satuan_idr) ||
    0;
  return unitCost * sale.qty;
}

// Totals cover all sales, like the report page. Best sellers cover one month (YYYY-MM).
// Expects the sales newest first, as the API returns them.
export function summarizeDashboard(products: Product[], sales: Transaction[], month: string): DashboardStats {
  const bySku = new Map<string, DashboardStats['top_products'][number]>();
  for (const sale of sales.filter(({ tanggal }) => tanggal.startsWith(month))) {
    const nama = products.find((product) => product.sku === sale.sku)?.nama || sale.sku;
    const entry = bySku.get(sale.sku) ?? { sku: sale.sku, nama, revenue: 0, qty_sold: 0 };
    entry.revenue += Number(sale.pendapatan_sgd) || 0;
    entry.qty_sold += sale.qty;
    bySku.set(sale.sku, entry);
  }

  return {
    total_products: products.length,
    total_transactions: sales.length,
    total_revenue_sgd: sales.reduce((sum, sale) => sum + (Number(sale.pendapatan_sgd) || 0), 0),
    total_modal_idr: sales.reduce((sum, sale) => sum + saleCostIdr(sale, products), 0),
    recent_transactions: sales.slice(0, 5).map((sale) => ({ ...sale, modal_total_IDR: saleCostIdr(sale, products) })),
    top_products: Array.from(bySku.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5),
  };
}
