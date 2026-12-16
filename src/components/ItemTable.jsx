import { currencyPrecise, number, STATUS_META } from '../format.js'

const columns = [
  { key: 'name', label: 'Item', align: 'text-left' },
  { key: 'category', label: 'Category', align: 'text-left' },
  { key: 'location', label: 'Location', align: 'text-left' },
  { key: 'quantity', label: 'Stock', align: 'text-right' },
  { key: 'unitCost', label: 'Unit cost', align: 'text-right' },
  { key: 'value', label: 'Value', align: 'text-right' },
]

export default function ItemTable({ items, sort, onSort, onEdit, onDelete, onAdjust, busyId }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {columns.map((col) => {
                const active = sort.key === col.key
                return (
                  <th
                    key={col.key}
                    className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 ${col.align}`}
                  >
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      {col.label}
                      <span className={active ? 'text-indigo-600' : 'text-slate-300'}>
                        {active && sort.dir === 'desc' ? '▼' : '▲'}
                      </span>
                    </button>
                  </th>
                )
              })}
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center">
                  <p className="text-sm font-medium text-slate-600">No items match your filters</p>
                  <p className="mt-1 text-xs text-slate-400">Try clearing the search or filters.</p>
                </td>
              </tr>
            )}
            {items.map((item) => {
              const meta = STATUS_META[item.status] || STATUS_META['in-stock']
              const busy = busyId === item.id
              return (
                <tr key={item.id} className={`transition-colors hover:bg-slate-50/70 ${busy ? 'opacity-60' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-2">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                      <div>
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-400">
                          {item.sku}
                          {item.supplier ? ` · ${item.supplier}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{item.category}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500">{item.location || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.name}`}
                        disabled={busy || item.quantity <= 0}
                        onClick={() => onAdjust(item, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        −
                      </button>
                      <div className="min-w-14 text-right">
                        <span className="font-semibold text-slate-900">{number.format(item.quantity)}</span>
                        <p className="text-[11px] leading-4 text-slate-400">reorder @ {item.reorderPoint}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Add one ${item.name}`}
                        disabled={busy}
                        onClick={() => onAdjust(item, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    <div className="mt-1 text-right">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600">
                    {currencyPrecise.format(item.unitCost)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-900">
                    {currencyPrecise.format(item.value)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
