import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true
  },
  build: {
    // Recommended settings for S3/CloudFront deployment
    // Remove hash from entry point for better CloudFront caching control
    rollupOptions: {
      output: {
        // Keep main.js as entry point for CloudFront routing
        entryFileNames: 'assets/main.js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash][extname]'
      }
    }
  }
})
