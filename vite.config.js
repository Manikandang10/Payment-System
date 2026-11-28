import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8081',
    },
  },
  preview: {
    proxy: {
      '/api': 'http://localhost:8081',
    },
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
