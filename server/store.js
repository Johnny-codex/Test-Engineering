import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const SEED_ITEMS = [
  { sku: 'ELC-1001', name: '27" 4K Monitor', category: 'Electronics', supplier: 'Nordic Display Co.', location: 'Warehouse A / Rack 1', quantity: 14, unitCost: 289.0, reorderPoint: 6 },
  { sku: 'ELC-1002', name: 'USB-C Docking Station', category: 'Electronics', supplier: 'Portline', location: 'Warehouse A / Rack 2', quantity: 5, unitCost: 149.5, reorderPoint: 8 },
  { sku: 'NET-2001', name: 'Managed 24-Port Switch', category: 'Networking', supplier: 'CoreLink', location: 'Warehouse B / Shelf 1', quantity: 9, unitCost: 420.0, reorderPoint: 4 },
  { sku: 'NET-2002', name: 'Cat6 Patch Cable 2m (50-pack)', category: 'Cables & Adapters', supplier: 'CoreLink', location: 'Warehouse B / Bin 7', quantity: 42, unitCost: 58.0, reorderPoint: 15 },
  { sku: 'NET-2003', name: 'Wi-Fi 6E Access Point', category: 'Networking', supplier: 'SkyMesh', location: 'Warehouse B / Shelf 2', quantity: 0, unitCost: 199.0, reorderPoint: 5 },
  { sku: 'OFF-3001', name: 'A4 Copy Paper (Box of 5)', category: 'Office Supplies', supplier: 'PaperTrail', location: 'Warehouse A / Aisle 4', quantity: 76, unitCost: 24.9, reorderPoint: 20 },
  { sku: 'OFF-3002', name: 'Ergonomic Gel Mouse Pad', category: 'Office Supplies', supplier: 'DeskWorks', location: 'Warehouse A / Aisle 4', quantity: 18, unitCost: 12.75, reorderPoint: 10 },
  { sku: 'FUR-4001', name: 'Standing Desk 140cm', category: 'Furniture', supplier: 'ErgoLine', location: 'Warehouse C / Floor', quantity: 7, unitCost: 549.0, reorderPoint: 3 },
  { sku: 'FUR-4002', name: 'Mesh Office Chair', category: 'Furniture', supplier: 'ErgoLine', location: 'Warehouse C / Floor', quantity: 3, unitCost: 239.0, reorderPoint: 5 },
  { sku: 'CBL-5001', name: 'HDMI 2.1 Cable 1.5m', category: 'Cables & Adapters', supplier: 'Portline', location: 'Warehouse A / Rack 3', quantity: 63, unitCost: 9.4, reorderPoint: 25 },
  { sku: 'CBL-5002', name: 'USB-C to DisplayPort Adapter', category: 'Cables & Adapters', supplier: 'Portline', location: 'Warehouse A / Rack 3', quantity: 11, unitCost: 21.0, reorderPoint: 12 },
  { sku: 'ELC-1003', name: 'Wireless Keyboard & Mouse Set', category: 'Electronics', supplier: 'KeyNova', location: 'Warehouse A / Rack 2', quantity: 27, unitCost: 54.25, reorderPoint: 10 },
]

export function emptyStore() {
  return { items: [], movements: [] }
}

export function seedStore() {
  const now = new Date().toISOString()
  return {
    items: SEED_ITEMS.map((item, index) => ({
      id: crypto.randomUUID(),
      ...item,
      createdAt: new Date(Date.now() - index * 3600_000).toISOString(),
      updatedAt: now,
    })),
    movements: [],
  }
}

export function loadStore(file) {
  if (!fs.existsSync(file)) {
    const store = seedStore()
    saveStore(file, store)
    return store
  }
  const raw = fs.readFileSync(file, 'utf8')
  const parsed = JSON.parse(raw || '{}')
  return {
    items: Array.isArray(parsed.items) ? parsed.items : [],
    movements: Array.isArray(parsed.movements) ? parsed.movements : [],
  }
}

export function saveStore(file, store) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2))
  fs.renameSync(tmp, file)
}

export function statusOf(item) {
  if (item.quantity <= 0) return 'out-of-stock'
  if (item.quantity <= item.reorderPoint) return 'low-stock'
  return 'in-stock'
}

export function withStatus(item) {
  const status = statusOf(item)
  return {
    ...item,
    status,
    value: roundCurrency(item.quantity * item.unitCost),
  }
}

function roundCurrency(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100
}

class ValidationError extends Error {}

function validatePayload(payload, existingItems, currentId = null) {
  const errors = []
  const name = String(payload?.name ?? '').trim()
  const sku = String(payload?.sku ?? '').trim().toUpperCase()
  const category = String(payload?.category ?? '').trim()
  const supplier = String(payload?.supplier ?? '').trim()
  const location = String(payload?.location ?? '').trim()
  const quantity = Number(payload?.quantity)
  const unitCost = Number(payload?.unitCost)
  const reorderPoint = Number(payload?.reorderPoint)

  if (!name) errors.push('Name is required.')
  if (!sku) errors.push('SKU is required.')
  if (!category) errors.push('Category is required.')
  if (!Number.isInteger(quantity) || quantity < 0) errors.push('Quantity must be a whole number of 0 or more.')
  if (!Number.isFinite(unitCost) || unitCost < 0) errors.push('Unit cost must be a number of 0 or more.')
  if (!Number.isInteger(reorderPoint) || reorderPoint < 0) errors.push('Reorder point must be a whole number of 0 or more.')

  if (sku && existingItems.some((item) => item.sku.toUpperCase() === sku && item.id !== currentId)) {
    errors.push(`SKU ${sku} is already in use.`)
  }

  if (errors.length) {
    const error = new ValidationError(errors.join(' '))
    error.errors = errors
    throw error
  }

  return { name, sku, category, supplier, location, quantity, unitCost: roundCurrency(unitCost), reorderPoint }
}

function logMovement(store, movement) {
  store.movements.unshift({
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    ...movement,
  })
  store.movements = store.movements.slice(0, 50)
}

export function listItems(store) {
  return store.items.map(withStatus)
}

export function createItem(store, payload) {
  const data = validatePayload(payload, store.items)
  const now = new Date().toISOString()
  const item = { id: crypto.randomUUID(), ...data, createdAt: now, updatedAt: now }
  store.items.unshift(item)
  logMovement(store, {
    type: 'create',
    itemId: item.id,
    sku: item.sku,
    name: item.name,
    delta: item.quantity,
    note: 'Item added to inventory',
  })
  return withStatus(item)
}

export function updateItem(store, id, payload) {
  const index = store.items.findIndex((item) => item.id === id)
  if (index === -1) return null
  const data = validatePayload(payload, store.items, id)
  const previous = store.items[index]
  const updated = { ...previous, ...data, updatedAt: new Date().toISOString() }
  store.items[index] = updated
  logMovement(store, {
    type: 'update',
    itemId: id,
    sku: updated.sku,
    name: updated.name,
    delta: updated.quantity - previous.quantity,
    note: 'Item details updated',
  })
  return withStatus(updated)
}

export function deleteItem(store, id) {
  const index = store.items.findIndex((item) => item.id === id)
  if (index === -1) return null
  const [removed] = store.items.splice(index, 1)
  logMovement(store, {
    type: 'delete',
    itemId: id,
    sku: removed.sku,
    name: removed.name,
    delta: -removed.quantity,
    note: 'Item removed from inventory',
  })
  return withStatus(removed)
}

export function adjustItem(store, id, payload) {
  const index = store.items.findIndex((item) => item.id === id)
  if (index === -1) return null
  const delta = Number(payload?.delta)
  if (!Number.isInteger(delta) || delta === 0) {
    throw new ValidationError('Adjustment must be a non-zero whole number.')
  }
  const current = store.items[index]
  const quantity = current.quantity + delta
  if (quantity < 0) {
    throw new ValidationError(`Cannot remove ${Math.abs(delta)} units: only ${current.quantity} in stock.`)
  }
  const updated = { ...current, quantity, updatedAt: new Date().toISOString() }
  store.items[index] = updated
  logMovement(store, {
    type: delta > 0 ? 'stock-in' : 'stock-out',
    itemId: id,
    sku: updated.sku,
    name: updated.name,
    delta,
    note: String(payload?.note ?? '').trim() || (delta > 0 ? 'Stock received' : 'Stock issued'),
  })
  return withStatus(updated)
}

export function summarize(store) {
  const items = listItems(store)
  const totalValue = roundCurrency(items.reduce((sum, item) => sum + item.value, 0))
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0)
  const lowStock = items.filter((item) => item.status === 'low-stock')
  const outOfStock = items.filter((item) => item.status === 'out-of-stock')

  const categories = new Map()
  for (const item of items) {
    const entry = categories.get(item.category) ?? { category: item.category, items: 0, units: 0, value: 0 }
    entry.items += 1
    entry.units += item.quantity
    entry.value = roundCurrency(entry.value + item.value)
    categories.set(item.category, entry)
  }

  return {
    totalItems: items.length,
    totalUnits,
    totalValue,
    lowStockCount: lowStock.length,
    outOfStockCount: outOfStock.length,
    needsReorderCount: lowStock.length + outOfStock.length,
    categories: [...categories.values()].sort((a, b) => b.value - a.value),
    categoriesList: [...categories.keys()].sort(),
    attention: items
      .filter((item) => item.status !== 'in-stock')
      .sort((a, b) => a.quantity - a.reorderPoint - (b.quantity - b.reorderPoint)),
    recentMovements: store.movements.slice(0, 12),
  }
}

export { ValidationError }
