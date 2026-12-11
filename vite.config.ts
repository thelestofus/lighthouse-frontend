import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 2000 },
  server: {
    proxy: {
      '/api/compliance': 'http://localhost:8081',
      '/api/learning': 'http://localhost:8082',
    },
  },
})
