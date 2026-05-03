import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Agora RTC SDK does not require COEP/COOP headers
  // No special server configuration needed
})

