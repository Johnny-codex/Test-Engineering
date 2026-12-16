import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { loadStore, saveStore } from './store.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const dataFile = process.env.DATA_FILE || path.join(rootDir, 'data', 'inventory.json')
const distDir = path.join(rootDir, 'dist')
const port = Number(process.env.PORT) || 3000
const host = process.env.HOST || '0.0.0.0'

const store = loadStore(dataFile)
const app = createApp({
  store,
  persist: (next) => saveStore(dataFile, next),
  distDir,
})

app.listen(port, host, () => {
  console.log(`Inventory dashboard listening on http://${host}:${port}`)
})
