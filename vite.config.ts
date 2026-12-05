import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
// @ts-expect-error — plain ESM server module, shared with the production server
import { createImageApi } from './server/imageSearch.mjs'

/** Mounts the server-side image search API on the dev and preview servers. */
function imageApi(): Plugin {
  const handler = createImageApi()
  return {
    name: 'reverie-image-api',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), imageApi()],
  build: { chunkSizeWarningLimit: 1500 },
})
