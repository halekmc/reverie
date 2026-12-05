// Production server: serves the built app (dist/) and the image search API.
// Usage: npm run build && npm start   (PORT via env)
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createImageApi } from './imageSearch.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')

const api = createImageApi()
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.tflite': 'application/octet-stream', '.webp': 'image/webp', '.jpg': 'image/jpeg' }

createServer((req, res) => {
  api(req, res, async () => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')
    let file = join(dist, path)
    try {
      if (!file.startsWith(dist) || !(await stat(file)).isFile()) throw new Error()
    } catch {
      file = join(dist, 'index.html') // SPA fallback
    }
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': file.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' })
    res.end(body)
  })
}).listen(Number(process.env.PORT ?? 4173), () => console.log(`Reverie running on http://localhost:${process.env.PORT ?? 4173}`))
