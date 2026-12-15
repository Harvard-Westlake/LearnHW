import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

export default defineConfig({
  root: fileURLToPath(new URL('./src/standalone/taylor-series-explorer/', import.meta.url)),
  base: '/taylor-series-explorer/',
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: fileURLToPath(new URL('./dist/taylor-series-explorer/', import.meta.url)),
    emptyOutDir: true,
  },
})
