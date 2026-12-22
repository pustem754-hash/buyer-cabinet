import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createApi } from './server/node.js'
import { openStore } from './server/store.js'

/** При разработке тот же API работает внутри Vite, отдельный сервер не нужен. */
const localApi: Plugin = {
  name: 'local-api',
  configureServer(server) {
    const respond = createApi(openStore(':memory:'))
    server.middlewares.use((req, res, next) => {
      if (!req.url?.startsWith('/api/')) return next()
      respond(req, res).catch(next)
    })
  },
}

// Относительный base: страница работает и в корне домена, и в любой подпапке.
export default defineConfig({
  base: './',
  plugins: [react(), localApi],
})
