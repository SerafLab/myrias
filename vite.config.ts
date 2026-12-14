import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves the site from /myrias/.
export default defineConfig({
  base: '/myrias/',
  plugins: [react()],
})
