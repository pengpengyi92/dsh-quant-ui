import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Prebundle before the first import, so initializing the worker cannot reload the tab.
  optimizeDeps: { include: ['sql.js'] },
  base: './',
})
