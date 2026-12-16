import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import {
  ValidationError,
  adjustItem,
  createItem,
  deleteItem,
  listItems,
  summarize,
  updateItem,
} from './store.js'

export function createApp({ store, persist, distDir }) {
  const app = express()
  app.use(express.json({ limit: '100kb' }))

  const commit = () => {
    if (typeof persist === 'function') persist(store)
  }

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  app.get('/api/summary', (_req, res) => {
    res.json(summarize(store))
  })

  app.get('/api/items', (req, res) => {
    const items = listItems(store)
    const q = String(req.query.q ?? '').trim().toLowerCase()
    const category = String(req.query.category ?? '').trim()
    const status = String(req.query.status ?? '').trim()
    let filtered = items

    if (q) {
      filtered = filtered.filter((item) =>
        [item.name, item.sku, item.supplier, item.location, item.category]
          .join(' ')
          .toLowerCase()
          .includes(q),
      )
    }
    if (category && category !== 'all') {
      filtered = filtered.filter((item) => item.category === category)
    }
    if (status && status !== 'all') {
      filtered = filtered.filter((item) => item.status === status)
    }

    res.json({ items: filtered, total: items.length })
  })

  app.post('/api/items', (req, res) => {
    try {
      const item = createItem(store, req.body)
      commit()
      res.status(201).json({ item })
    } catch (error) {
      handleError(error, res)
    }
  })

  app.put('/api/items/:id', (req, res) => {
    try {
      const item = updateItem(store, req.params.id, req.body)
      if (!item) return res.status(404).json({ error: 'Item not found.' })
      commit()
      res.json({ item })
    } catch (error) {
      handleError(error, res)
    }
  })

  app.patch('/api/items/:id/adjust', (req, res) => {
    try {
      const item = adjustItem(store, req.params.id, req.body)
      if (!item) return res.status(404).json({ error: 'Item not found.' })
      commit()
      res.json({ item })
    } catch (error) {
      handleError(error, res)
    }
  })

  app.delete('/api/items/:id', (req, res) => {
    const item = deleteItem(store, req.params.id)
    if (!item) return res.status(404).json({ error: 'Item not found.' })
    commit()
    res.json({ item })
  })

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found.' })
  })

  if (distDir && fs.existsSync(distDir)) {
    app.use(express.static(distDir))
    app.get('/*splat', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  return app
}

function handleError(error, res) {
  if (error instanceof ValidationError) {
    return res.status(400).json({ error: error.message, errors: error.errors })
  }
  console.error(error)
  res.status(500).json({ error: 'Unexpected server error.' })
}
