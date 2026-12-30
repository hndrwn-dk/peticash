import type { ReactNode } from 'react';
import { useLanguage } from './Language';

type Entry = [label: string, value: number];

const NoData = ({ children }: { children: ReactNode }) => (
  <p className="py-10 text-center text-sm text-gray-500">{children}</p>
);

/** Largest first. Every bar carries its own label and value, so the list also reads as a table. */
export function BarList({ data, format, empty, limit = 6 }: {
  data: Record<string, number>;
  format: (value: number) => string;
  empty: string;
  limit?: number;
}) {
  const { t } = useLanguage();
  const entries = (Object.entries(data) as Entry[]).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return <NoData>{empty}</NoData>;
  const max = entries[0][1];
  const hidden = entries.length - limit;

  return (
    <>
      <ul className="space-y-4">
        {entries.slice(0, limit).map(([label, value]) => (
          <li key={label}>
            <div className="mb-1.5 flex justify-between gap-4 text-sm">
              <span className="truncate text-gray-700" title={label}>{label}</span>
              <span className="shrink-0 font-semibold tabular-nums text-gray-900">{format(value)}</span>
            </div>
            <div className="bar" style={{ width: `${(value / max) * 100}%` }} />
          </li>
        ))}
      </ul>
      {hidden > 0 && <p className="mt-4 text-sm text-gray-500">{t('dan {n} lainnya', { n: hidden })}</p>}
    </>
  );
}

/** One column per month. A single month is a number, not a chart. */
export function MonthlyColumns({ labels, values, format, empty }: {
  labels: string[];
  values: number[];
  format: (value: number) => string;
  empty: string;
}) {
  const max = Math.max(0, ...values);
  if (max === 0) return <NoData>{empty}</NoData>;

  if (values.length === 1) {
    return (
      <div className="py-6">
        <p className="hero-number">{format(values[0])}</p>
        <p className="mt-2 text-sm text-gray-500">{labels[0]}</p>
      </div>
    );
  }

  return (
    <ul className="columns-chart">
      {values.map((value, i) => (
        <li key={labels[i]}>
          <div className="columns-plot">
            <span className="text-xs font-semibold tabular-nums text-gray-900 sm:text-sm">{format(value)}</span>
            <div className="column" style={{ height: `${(value / max) * 84}%` }} />
          </div>
          <span className="text-xs text-gray-500">{labels[i]}</span>
        </li>
      ))}
    </ul>
  );
}
