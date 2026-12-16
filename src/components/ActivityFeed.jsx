import { timeAgo } from '../format.js'

const typeStyles = {
  'stock-in': { label: 'Stock in', tone: 'bg-emerald-50 text-emerald-700' },
  'stock-out': { label: 'Stock out', tone: 'bg-rose-50 text-rose-700' },
  create: { label: 'Added', tone: 'bg-indigo-50 text-indigo-700' },
  update: { label: 'Edited', tone: 'bg-slate-100 text-slate-600' },
  delete: { label: 'Removed', tone: 'bg-slate-100 text-slate-600' },
}

export default function ActivityFeed({ movements }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Recent activity</h2>
      <p className="mt-0.5 text-xs text-slate-500">Latest stock movements and edits</p>
      {movements.length === 0 ? (
        <p className="mt-5 text-sm text-slate-400">
          No activity yet. Adjust a stock level to see movements here.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {movements.map((movement) => {
            const meta = typeStyles[movement.type] || typeStyles.update
            const sign = movement.delta > 0 ? '+' : ''
            return (
              <li key={movement.id} className="flex items-start gap-3">
                <span className={`mt-0.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.tone}`}>
                  {meta.label}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{movement.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {movement.note}
                    {movement.delta !== 0 && movement.type !== 'update' && (
                      <span className={movement.delta > 0 ? ' text-emerald-600' : ' text-rose-600'}>
                        {' '}
                        ({sign}
                        {movement.delta})
                      </span>
                    )}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(movement.at)}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
