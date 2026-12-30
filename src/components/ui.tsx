import type { CSSProperties, ReactNode } from 'react';

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

/** `lead` gives the first number the most weight */
export function Stats({ items, loading = false, lead = false }: {
  items: { label: string; value: ReactNode }[];
  loading?: boolean;
  lead?: boolean;
}) {
  return (
    <dl className={`stats ${lead ? 'stats-lead' : ''}`} style={{ '--stats': items.length } as CSSProperties} aria-busy={loading}>
      {items.map(({ label, value }) => (
        <div key={label} className="stat">
          <dt>{label}</dt>
          <dd>{loading ? <span className="skeleton h-7 w-24" /> : value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Loading({ label, rows = 5 }: { label: string; rows?: number }) {
  return (
    <div role="status" className="space-y-5 py-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="skeleton h-5" style={{ width: `${92 - i * 9}%` }} />
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="py-10 text-center">
      <p className="font-semibold text-gray-900">{title}</p>
      {children && <div className="mt-1 text-sm text-gray-500">{children}</div>}
    </div>
  );
}

export function Segmented<T extends string | number>({ label, options, value, onChange }: {
  label: string;
  options: { value: T; label: string; title?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <div
      role="group"
      aria-label={label}
      className="segmented"
      style={{ '--count': options.length, '--index': index } as CSSProperties}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          title={option.title}
          aria-label={option.title}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
