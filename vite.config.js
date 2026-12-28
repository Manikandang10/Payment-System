
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

const apiProxy = {
  '/api': {
    target: 'http://localhost:8081',
    changeOrigin: true,
    secure: false,
  },
}

export default defineConfig({
  plugins: [react()],

  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: apiProxy,
  },

  preview: {
    host: '0.0.0.0',
    port: 4173,
    proxy: apiProxy,
  },

  build: {
    rollupOptions: {
      input: {
        classic: resolve(projectRoot, 'index.html'),
        premium: resolve(projectRoot, 'premium.html'),
      },
    },
  },
})
