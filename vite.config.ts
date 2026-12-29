import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig(({ mode }) => mode === 'single'
  ? { plugins: [react(), tailwindcss(), viteSingleFile()], build: { assetsInlineLimit: 1e8, chunkSizeWarningLimit: 1e5 } }
  : { base: './', plugins: [react(), tailwindcss()] })
