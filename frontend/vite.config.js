import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Quick tunnels (Cloudflare) serve the app under *.trycloudflare.com. Vite blocks unknown
// Host headers by default, so allow that domain. Used to test the microphone on a phone over HTTPS.
const tunnelHosts = ['.trycloudflare.com']

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { allowedHosts: tunnelHosts },
  preview: { allowedHosts: tunnelHosts },
})