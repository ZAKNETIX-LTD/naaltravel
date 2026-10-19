import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { amadeusApiPlugin } from './server/plugin.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), amadeusApiPlugin()],
  server: {
    host: true,
    port: 5173,
  },
})
