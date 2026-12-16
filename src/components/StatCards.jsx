import { currency, number } from '../format.js'

const icons = {
  items: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" strokeLinejoin="round" />
      <path d="M3 8l9 5 9-5M12 13v8" strokeLinejoin="round" />
    </svg>
  ),
  units: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <rect x="3" y="4" width="7" height="7" rx="1.5" />
      <rect x="14" y="4" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  value: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path d="M12 3v18M7.5 7.5c0-1.4 2-2.5 4.5-2.5s4.5 1.1 4.5 2.5-2 2.5-4.5 2.5-4.5 1.1-4.5 2.5 2 2.5 4.5 2.5 4.5 1.1 4.5 2.5" strokeLinecap="round" />
    </svg>
  ),
  alert: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path d="M12 9v4M12 17h.01M10.3 3.9 2.6 17.1A1.8 1.8 0 0 0 4.2 19.8h15.6a1.8 1.8 0 0 0 1.6-2.7L13.7 3.9a1.9 1.9 0 0 0-3.4 0Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
}

export default function StatCards({ summary }) {
  const cards = [
    {
      key: 'items',
      label: 'Total SKUs',
      value: number.format(summary.totalItems),
      hint: `${summary.categories.length} categories`,
      tone: 'text-indigo-600 bg-indigo-50',
    },
    {
      key: 'units',
      label: 'Units in stock',
      value: number.format(summary.totalUnits),
      hint: 'Across all locations',
      tone: 'text-sky-600 bg-sky-50',
    },
    {
      key: 'value',
      label: 'Inventory value',
      value: currency.format(summary.totalValue),
      hint: 'At unit cost',
      tone: 'text-emerald-600 bg-emerald-50',
    },
    {
      key: 'alert',
      label: 'Needs reorder',
      value: number.format(summary.needsReorderCount),
      hint: `${summary.lowStockCount} low · ${summary.outOfStockCount} out`,
      tone: 'text-amber-600 bg-amber-50',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div key={card.key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">{card.label}</p>
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.tone}`}>
              {icons[card.key]}
            </span>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{card.value}</p>
          <p className="mt-1 text-xs text-slate-500">{card.hint}</p>
        </div>
      ))}
    </div>
  )
}
