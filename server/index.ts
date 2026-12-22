import { readFileSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { order } from '../src/domain/order.js'
import { createApi } from './node.js'
import { openStore } from './store.js'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
}

// Собранная страница мала, поэтому читается в память при старте.
// Отдать можно только файл из этого списка: выйти за пределы dist запросом нельзя.
const files = new Map(
  readdirSync('dist', { recursive: true, encoding: 'utf8' })
    .filter((name) => statSync(join('dist', name)).isFile())
    // Счёт выдаёт только API: он проверяет этап заявки.
    .filter((name) => name !== order.invoice.filename)
    .map((name) => [
      `/${name.replaceAll('\\', '/')}`,
      { type: TYPES[extname(name)] ?? 'application/octet-stream', body: readFileSync(join('dist', name)) },
    ]),
)

const respondWithApi = createApi(openStore(process.env.DB_PATH ?? 'cabinet.db'))

const server = createServer(async (req, res) => {
  try {
    const path = (req.url ?? '/').split('?')[0]
    if (path.startsWith('/api/')) return await respondWithApi(req, res)

    const file = files.get(path === '/' ? '/index.html' : path)
    if (!file || (req.method !== 'GET' && req.method !== 'HEAD')) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Не найдено')
      return
    }
    res.writeHead(200, {
      'content-type': file.type,
      'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'x-content-type-options': 'nosniff',
    })
    res.end(req.method === 'HEAD' ? undefined : file.body)
  } catch (error) {
    console.error(error)
    if (!res.headersSent) res.writeHead(500)
    res.end()
  }
})

const port = Number(process.env.PORT ?? 3000)
server.listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`))
