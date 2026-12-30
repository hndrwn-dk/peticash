export { formatDate, formatMonthLabel, formatSgd } from './invoice-print';

export function formatIdr(value: unknown): string {
  return `Rp ${(Number(value) || 0).toLocaleString('id-ID')}`;
}
