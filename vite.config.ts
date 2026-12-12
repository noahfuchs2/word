import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Keep the entire production build usable offline, even from file:// in WebView2.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  server: { allowedHosts: ['.e2b.app'] },
  preview: { allowedHosts: ['.e2b.app'] },
  build: { target: 'es2022', reportCompressedSize: false },
  test: { include: ['tests/*.test.ts'] },
})
