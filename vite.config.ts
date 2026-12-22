import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { handle } from './server/handler.js'

/** Локально тот же обработчик API работает внутри Vite, отдельный сервер не нужен. */
async function serveApi(req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction) {
  if (!req.url?.startsWith('/api/')) return next()
  try {
    const chunks: Buffer[] = []
    for await (const chunk of req) chunks.push(chunk as Buffer)
    const response = await handle(
      new Request(`http://${req.headers.host}${req.url}`, {
        method: req.method,
        headers: { cookie: req.headers.cookie ?? '' },
        body: chunks.length > 0 ? Buffer.concat(chunks) : undefined,
      }),
    )
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
  } catch (error) {
    next(error)
  }
}

const localApi: Plugin = {
  name: 'local-api',
  configureServer: (server) => void server.middlewares.use(serveApi),
  configurePreviewServer: (server) => void server.middlewares.use(serveApi),
}

// Относительный base: сборка работает и в корне домена, и в подпапке GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react(), localApi],
})
