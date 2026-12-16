import { currency, number } from '../format.js'

export default function CategoryChart({ categories }) {
  const max = Math.max(1, ...categories.map((c) => c.value))
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Value by category</h2>
      <p className="mt-0.5 text-xs text-slate-500">Inventory cost split across categories</p>
      <div className="mt-5 space-y-4">
        {categories.length === 0 && <p className="text-sm text-slate-400">No categories yet.</p>}
        {categories.map((cat, index) => (
          <div key={cat.category}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">{cat.category}</span>
              <span className="text-slate-500">
                {currency.format(cat.value)} · {number.format(cat.units)} units
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={
                  index === 0
                    ? 'h-full rounded-full bg-indigo-600'
                    : index === 1
                      ? 'h-full rounded-full bg-indigo-400'
                      : 'h-full rounded-full bg-indigo-300'
                }
                style={{ width: `${Math.max(3, (cat.value / max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
