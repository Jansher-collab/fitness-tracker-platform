import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

const nm = (name: string) =>
  new RegExp(`[\\\\/]node_modules[\\\\/]${name}`)

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Long-lived vendor groups are ordered most specific first so each
        // dependency lands in a stable, cacheable chunk.
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: nm('(react|react-dom|react-router|react-router-dom|scheduler)[\\\\/]') },
            { name: 'vendor-charts', test: nm('(recharts|d3-[a-z-]+|victory-vendor)[\\\\/]') },
            { name: 'vendor-calendar', test: nm('@fullcalendar[\\\\/]') },
            { name: 'vendor-preload', test: /preload-helper/ },
            { name: 'vendor-pdf', test: nm('jspdf[\\\\/]') },
            { name: 'vendor-pdf-render', test: nm('(html2canvas|canvg|dompurify)[\\\\/]') },
            { name: 'vendor-socket', test: nm('(socket\\.io|engine\\.io)') },
            { name: 'vendor-data', test: nm('(papaparse|date-fns)[\\\\/]') },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
})
