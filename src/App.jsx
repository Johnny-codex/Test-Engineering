import { useCallback, useEffect, useMemo, useState } from 'react'
import * as api from './api.js'
import StatCards from './components/StatCards.jsx'
import ItemTable from './components/ItemTable.jsx'
import ItemModal from './components/ItemModal.jsx'
import CategoryChart from './components/CategoryChart.jsx'
import ActivityFeed from './components/ActivityFeed.jsx'

const EMPTY_SUMMARY = {
  totalItems: 0,
  totalUnits: 0,
  totalValue: 0,
  lowStockCount: 0,
  outOfStockCount: 0,
  needsReorderCount: 0,
  categories: [],
  categoriesList: [],
  attention: [],
  recentMovements: [],
}

export default function App() {
  const [items, setItems] = useState([])
  const [summary, setSummary] = useState(EMPTY_SUMMARY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState({ key: 'name', dir: 'asc' })
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const refresh = useCallback(async () => {
    try {
      const [itemsRes, summaryRes] = await Promise.all([api.fetchItems(), api.fetchSummary()])
      setItems(itemsRes.items)
      setSummary(summaryRes)
      setError('')
    } catch (err) {
      setError(err.message || 'Could not load inventory data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2800)
    return () => clearTimeout(timer)
  }, [toast])

  const categories = useMemo(() => summary.categoriesList ?? [], [summary])
  const attentionSkuSet = useMemo(
    () => new Set((summary.attention ?? []).map((item) => item.id)),
    [summary],
  )

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = items.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (status === 'needs-reorder' && !attentionSkuSet.has(item.id)) return false
      if (status !== 'all' && status !== 'needs-reorder' && item.status !== status) return false
      if (q) {
        return [item.name, item.sku, item.supplier, item.location, item.category]
          .join(' ')
          .toLowerCase()
          .includes(q)
      }
      return true
    })

    const dir = sort.dir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      const left = a[sort.key]
      const right = b[sort.key]
      if (typeof left === 'number' && typeof right === 'number') return (left - right) * dir
      return String(left).localeCompare(String(right)) * dir
    })
  }, [items, query, category, status, sort, attentionSkuSet])

  const handleSort = (key) => {
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
  }

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditing(item)
    setModalOpen(true)
  }

  const handleSubmit = async (payload) => {
    if (editing) {
      await api.updateItem(editing.id, payload)
      setToast('Item updated')
    } else {
      await api.createItem(payload)
      setToast('Item added to inventory')
    }
    setModalOpen(false)
    setEditing(null)
    await refresh()
  }

  const handleDelete = async (item) => {
    if (!window.confirm(`Remove ${item.name} (${item.sku}) from inventory?`)) return
    setBusyId(item.id)
    try {
      await api.deleteItem(item.id)
      setToast('Item removed')
      await refresh()
    } catch (err) {
      setError(err.message || 'Could not delete item.')
    } finally {
      setBusyId(null)
    }
  }

  const handleAdjust = async (item, delta) => {
    setBusyId(item.id)
    try {
      await api.adjustItem(item.id, delta, delta > 0 ? 'Quick stock in' : 'Quick stock out')
      await refresh()
    } catch (err) {
      setError(err.message || 'Could not adjust stock.')
    } finally {
      setBusyId(null)
    }
  }

  const clearFilters = () => {
    setQuery('')
    setCategory('all')
    setStatus('all')
  }

  const filtersActive = query.trim() !== '' || category !== 'all' || status !== 'all'

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-5 w-5">
                <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" strokeLinejoin="round" />
                <path d="M3 8l9 5 9-5M12 13v8" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">StockPilot</h1>
              <p className="text-xs text-slate-500">Inventory dashboard</p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
            Add item
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200"
          >
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="text-xs font-semibold underline">
              Dismiss
            </button>
          </div>
        )}

        <StatCards summary={summary} />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="space-y-4 xl:col-span-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="relative flex-1">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.2-3.2" strokeLinecap="round" />
                  </svg>
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by name, SKU, supplier or location…"
                    aria-label="Search inventory"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Filter by category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="all">All categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="all">All statuses</option>
                    <option value="needs-reorder">Needs reorder</option>
                    <option value="in-stock">In stock</option>
                    <option value="low-stock">Low stock</option>
                    <option value="out-of-stock">Out of stock</option>
                  </select>
                  {filtersActive && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Showing <span className="font-semibold text-slate-700">{visibleItems.length}</span> of {items.length}{' '}
                items
              </p>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading inventory…
              </div>
            ) : (
              <ItemTable
                items={visibleItems}
                sort={sort}
                onSort={handleSort}
                onEdit={openEdit}
                onDelete={handleDelete}
                onAdjust={handleAdjust}
                busyId={busyId}
              />
            )}
          </div>

          <div className="space-y-4">
            <CategoryChart categories={summary.categories ?? []} />
            <ActivityFeed movements={summary.recentMovements ?? []} />
          </div>
        </div>
      </main>

      {modalOpen && (
        <ItemModal
          item={editing}
          categories={categories}
          onClose={() => {
            setModalOpen(false)
            setEditing(null)
          }}
          onSubmit={handleSubmit}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}
