import { useEffect, useState } from 'react'

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: '',
  supplier: '',
  location: '',
  quantity: '0',
  unitCost: '',
  reorderPoint: '5',
}

const fieldClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'

export default function ItemModal({ item, categories, onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const isEdit = Boolean(item)

  useEffect(() => {
    if (item) {
      setForm({
        name: item.name ?? '',
        sku: item.sku ?? '',
        category: item.category ?? '',
        supplier: item.supplier ?? '',
        location: item.location ?? '',
        quantity: String(item.quantity ?? 0),
        unitCost: String(item.unitCost ?? ''),
        reorderPoint: String(item.reorderPoint ?? 0),
      })
    } else {
      setForm(EMPTY_FORM)
    }
    setError('')
  }, [item])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSubmit({
        name: form.name,
        sku: form.sku,
        category: form.category,
        supplier: form.supplier,
        location: form.location,
        quantity: Number(form.quantity),
        unitCost: Number(form.unitCost),
        reorderPoint: Number(form.reorderPoint),
      })
    } catch (err) {
      setError(err.message || 'Could not save item.')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{isEdit ? 'Edit item' : 'Add inventory item'}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEdit ? 'Update product details and stock thresholds.' : 'Create a new SKU to track in your inventory.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2 block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Item name</span>
              <input className={fieldClass} value={form.name} onChange={update('name')} placeholder="e.g. 27&quot; 4K Monitor" required />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">SKU</span>
              <input className={fieldClass} value={form.sku} onChange={update('sku')} placeholder="ELC-1004" required />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Category</span>
              <input
                className={fieldClass}
                value={form.category}
                onChange={update('category')}
                list="category-options"
                placeholder="Electronics"
                required
              />
              <datalist id="category-options">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Supplier</span>
              <input className={fieldClass} value={form.supplier} onChange={update('supplier')} placeholder="Nordic Display Co." />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Location</span>
              <input className={fieldClass} value={form.location} onChange={update('location')} placeholder="Warehouse A / Rack 1" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Quantity on hand</span>
              <input className={fieldClass} type="number" min="0" step="1" value={form.quantity} onChange={update('quantity')} required />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Reorder point</span>
              <input className={fieldClass} type="number" min="0" step="1" value={form.reorderPoint} onChange={update('reorderPoint')} required />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Unit cost (USD)</span>
              <input className={fieldClass} type="number" min="0" step="0.01" value={form.unitCost} onChange={update('unitCost')} placeholder="149.50" required />
            </label>
            <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
              <p>
                <span className="font-medium text-slate-700">Stock status preview:</span>{' '}
                {Number(form.quantity) <= 0
                  ? 'Out of stock'
                  : Number(form.quantity) <= Number(form.reorderPoint)
                    ? 'Low stock'
                    : 'In stock'}
              </p>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
