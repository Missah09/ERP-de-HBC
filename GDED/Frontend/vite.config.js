import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GDED (module de l'ERP HBC) : interface seulement pour l'instant.
// L'API (/api) est celle du Django de l'ERP (GestiStock, port 8000) : même connexion que l'accueil de l'ERP.
// Le proxy garde l'en-tête Host (changeOrigin: false), comme pour l'accueil de l'ERP (port 3001).
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    host: '127.0.0.1',
    port: 3002,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false },
    },
  },
  preview: { host: '127.0.0.1', port: 3002, strictPort: true },
})
