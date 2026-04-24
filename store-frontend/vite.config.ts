import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  css: {
    postcss: './postcss.config.js',
  },

  resolve: {
    extensions: ['.tsx', '.ts', '.jsx', '.js']
  },

  server: {
    host: '0.0.0.0',
    port: 3002,
    strictPort: false,
    middlewareMode: false,
    open: true,
  }
})