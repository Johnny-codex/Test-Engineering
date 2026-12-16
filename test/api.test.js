import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../server/app.js'
import { adjustItem, createItem, deleteItem, seedStore, summarize, updateItem, withStatus } from '../server/store.js'

function makeServer() {
  const store = seedStore()
  const app = createApp({ store, persist: () => {} })
  const host = '127.0.0.1'
  return new Promise((resolve) => {
    const server = app.listen(0, host, () => {
      const { port } = server.address()
      resolve({ server, store, base: `http://${host}:${port}` })
    })
  })
}

test('store derives stock status from quantity and reorder point', () => {
  assert.equal(withStatus({ quantity: 0, unitCost: 2, reorderPoint: 5 }).status, 'out-of-stock')
  assert.equal(withStatus({ quantity: 5, unitCost: 2, reorderPoint: 5 }).status, 'low-stock')
  assert.equal(withStatus({ quantity: 6, unitCost: 2, reorderPoint: 5 }).status, 'in-stock')
})

test('store validates payloads and rejects duplicate SKUs', () => {
  const store = seedStore()
  assert.throws(() => createItem(store, { name: '', sku: '', quantity: -1 }), /Name is required/)
  const existing = store.items[0]
  assert.throws(
    () =>
      createItem(store, {
        name: 'Duplicate',
        sku: existing.sku.toLowerCase(),
        category: 'Test',
        quantity: 1,
        unitCost: 1,
        reorderPoint: 1,
      }),
    /already in use/,
  )
})

test('store adjusts stock and blocks negative quantities', () => {
  const store = seedStore()
  const seed = store.items.find((entry) => entry.quantity > 0)
  const current = () => store.items.find((entry) => entry.id === seed.id)
  const before = current().quantity
  adjustItem(store, seed.id, { delta: 4, note: 'Restock' })
  assert.equal(current().quantity, before + 4)
  assert.equal(store.movements[0].type, 'stock-in')
  assert.throws(() => adjustItem(store, seed.id, { delta: -99999 }), /Cannot remove/)
  adjustItem(store, seed.id, { delta: -2 })
  assert.equal(current().quantity, before + 2)
  assert.equal(store.movements[0].type, 'stock-out')
})

test('summary aggregates totals, value and categories', () => {
  const store = seedStore()
  const summary = summarize(store)
  assert.equal(summary.totalItems, store.items.length)
  assert.equal(summary.needsReorderCount, summary.lowStockCount + summary.outOfStockCount)
  const expectedValue = Math.round(store.items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0) * 100) / 100
  assert.equal(summary.totalValue, expectedValue)
  assert.ok(summary.categories.length > 1)
  assert.ok(summary.attention.every((item) => item.status !== 'in-stock'))
})

test('HTTP API supports list, filters, CRUD and stock adjustment', async () => {
  const { server, base, store } = await makeServer()
  try {
    const summary = await (await fetch(`${base}/api/summary`)).json()
    assert.ok(summary.totalItems > 0)

    const list = await (await fetch(`${base}/api/items?status=out-of-stock`)).json()
    assert.ok(list.items.length > 0)
    assert.ok(list.items.every((item) => item.status === 'out-of-stock'))

    const search = await (await fetch(`${base}/api/items?q=monitor`)).json()
    assert.equal(search.items.length, 1)

    const created = await fetch(`${base}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Widget',
        sku: 'TST-9001',
        category: 'Test',
        supplier: 'Acme',
        location: 'Lab',
        quantity: 2,
        unitCost: 10.5,
        reorderPoint: 3,
      }),
    })
    assert.equal(created.status, 201)
    const { item } = await created.json()
    assert.equal(item.status, 'low-stock')
    assert.equal(item.value, 21)

    const invalid = await fetch(`${base}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bad', sku: 'TST-9001', category: 'Test', quantity: 1, unitCost: 1, reorderPoint: 0 }),
    })
    assert.equal(invalid.status, 400)
    assert.match((await invalid.json()).error, /already in use/)

    const adjusted = await fetch(`${base}/api/items/${item.id}/adjust`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta: -2 }),
    })
    assert.equal(adjusted.status, 200)
    assert.equal((await adjusted.json()).item.status, 'out-of-stock')

    const negative = await fetch(`${base}/api/items/${item.id}/adjust`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta: -1 }),
    })
    assert.equal(negative.status, 400)

    const updated = await fetch(`${base}/api/items/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Widget Pro',
        sku: 'TST-9001',
        category: 'Test',
        supplier: 'Acme',
        location: 'Lab',
        quantity: 10,
        unitCost: 12,
        reorderPoint: 3,
      }),
    })
    assert.equal(updated.status, 200)
    assert.equal((await updated.json()).item.status, 'in-stock')

    const removed = await fetch(`${base}/api/items/${item.id}`, { method: 'DELETE' })
    assert.equal(removed.status, 200)
    assert.equal(store.items.some((entry) => entry.id === item.id), false)

    const missing = await fetch(`${base}/api/items/does-not-exist`, { method: 'DELETE' })
    assert.equal(missing.status, 404)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})

test('updateItem and deleteItem return null for unknown ids', () => {
  const store = seedStore()
  assert.equal(updateItem(store, 'nope', {}), null)
  assert.equal(deleteItem(store, 'nope'), null)
})
