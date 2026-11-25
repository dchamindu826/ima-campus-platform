import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/',
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    target: ['es2020', 'safari14'],
    sourcemap: false, 
    rollupOptions: {
        output: {
            manualChunks: undefined,
        },
    },
  },
  preview: {
    port: 3000,
    host: '127.0.0.1',
    allowedHosts: true,
  },
  server: {
    host: '0.0.0.0', 
    port: 5173,
    strictPort: true, 
    allowedHosts: true,
  }
})