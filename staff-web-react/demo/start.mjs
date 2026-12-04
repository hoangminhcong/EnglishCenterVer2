import { fileURLToPath } from 'node:url'
import { build, preview } from 'vite'
import { demoApi } from './api.mjs'

// Keep the demo bundle and its API separate from the production build.
const root = fileURLToPath(new URL('../', import.meta.url))
const outDir = '.cache/demo-dist'
const port = Number(process.env.STAFF_DEMO_PORT || 5195)
await build({
  root,
  mode: 'demo',
  define: {
    'import.meta.env.VITE_STAFF_API_BASE_URL': JSON.stringify('/api/v1'),
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api/v1'),
  },
  build: { outDir },
  logLevel: 'warn',
})
const server = await preview({
  root,
  mode: 'demo',
  build: { outDir },
  preview: { host: '127.0.0.1', port, strictPort: true },
  plugins: [
    {
      name: 'staff-demo-api',
      configurePreviewServer(server) {
        server.middlewares.use(demoApi())
      },
    },
  ],
})
server.printUrls()
