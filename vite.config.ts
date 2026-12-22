import { createRequire } from 'node:module'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Connect } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Runs the deployed Azure function locally, so dev and preview serve the same /api/prices.
const pricesFunction = createRequire(import.meta.url)('./api/prices/index.js')

const pricesMiddleware: Connect.NextHandleFunction = async (req, res, next) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  if (req.method !== 'GET' || url.pathname !== '/api/prices') {
    next()
    return
  }

  const context = { log: console, res: { status: 200, headers: {}, body: {} } }
  await pricesFunction(context, { query: Object.fromEntries(url.searchParams) })
  res.writeHead(context.res.status, context.res.headers)
  res.end(JSON.stringify(context.res.body))
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    {
      name: 'monkeyhacks-prices-api',
      configureServer(server) {
        server.middlewares.use(pricesMiddleware)
      },
      configurePreviewServer(server) {
        server.middlewares.use(pricesMiddleware)
      },
    },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
