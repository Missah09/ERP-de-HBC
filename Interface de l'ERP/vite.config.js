import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ERP HBC : interface seulement. L'API (/api) est celle de GestiStock (Django, port 8000).
// Le proxy garde l'en-tête Host d'origine (changeOrigin: false) : pour Django, la page et
// l'API ont alors la même origine (http://127.0.0.1:3001), et la protection CSRF l'accepte.
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    host: '127.0.0.1',
    port: 3001,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false },
    },
  },
  preview: { host: '127.0.0.1', port: 3001, strictPort: true },
})
