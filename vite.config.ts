import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves the site from /poster-mosaic/.
export default defineConfig({
  base: '/poster-mosaic/',
  plugins: [react()],
})
