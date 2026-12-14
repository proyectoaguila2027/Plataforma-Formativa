import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import api from './api/campus.js'
function campus(server) {
  Object.assign(process.env, loadEnv('development', process.cwd(), 'AGUILA_'))
  server.middlewares.use('/api/campus', api)
}
export default defineConfig({
  plugins: [react(),tailwindcss(),{name:'campus',configureServer:campus,configurePreviewServer:campus}],
  server:{fs:{deny:['**/.env*','**/.git/**','**/server/**','**/api/**']}},
  build:{chunkSizeWarningLimit:750}
})
