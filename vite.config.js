import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { ipfsMiddleware } from './server/ipfs.mjs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), {name:'local-ipfs',configureServer(server){server.middlewares.use(ipfsMiddleware)},configurePreviewServer(server){server.middlewares.use(ipfsMiddleware)}}],
  server:{host:'127.0.0.1'}, preview:{host:'127.0.0.1'},
})
