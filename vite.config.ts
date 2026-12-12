import { defineConfig } from 'vitest/config'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Keep the entire production build usable offline, even from file:// in WebView2.
export default defineConfig({
  base: './',
  define: { __VELLARO_VERSION__: JSON.stringify(JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version) },
  plugins: [react(), viteSingleFile()],
  server: { allowedHosts: ['.e2b.app'] },
  preview: { allowedHosts: ['.e2b.app'] },
  build: { target: 'es2022', reportCompressedSize: false },
  test: { include: ['tests/*.test.ts'] },
})
