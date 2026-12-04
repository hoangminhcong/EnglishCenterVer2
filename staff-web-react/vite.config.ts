import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'import.meta.env.VITE_STAFF_DEMO_PORT': JSON.stringify(env.STAFF_DEMO_PORT || '5195'),
    },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 5194,
      strictPort: true,
      proxy: {
        '/api': { target: env.STAFF_API_PROXY || 'http://localhost:3000', changeOrigin: true },
      },
    },
    preview: { port: 4194, strictPort: true },
  }
})
