import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative paths let the built site run from any folder.
export default defineConfig({
  base: './',
  plugins: [react()],
})
