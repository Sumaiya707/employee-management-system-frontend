// Main purpose: Configures the Vite dev server, React plugin and API proxy.
import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Development proxy: the browser only talks to http://localhost:5173, and Vite
// forwards every request that starts with /api to the EMS backend. The browser
// sees one origin, so the login cookie and the backend's CORS/CSRF checks work
// without hard-coding the backend address in the app.
//
// EMS_API_TARGET changes where /api goes (default: the backend on port 5000).
// Set it in .env.local or the shell, e.g. EMS_API_TARGET=http://localhost:5001
// Vite does not put .env files into process.env for this config file, so
// loadEnv reads them here (prefix '' = all variables, shell values win).

// https://vite.dev/config/
// Read the environment variables and choose the backend address to proxy to.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.EMS_API_TARGET || 'http://localhost:5000'

  return {
    // Enable React and Tailwind CSS support.
    plugins: [react(), tailwindcss()],
    resolve: {
      // "@/..." means "src/..." (same alias as jsconfig.json and components.json).
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    // Dev server settings and the /api proxy to the backend.
    server: {
      // The backend only accepts browser requests from its CLIENT_URL
      // (http://localhost:5173), so do not silently move to another port.
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: apiTarget,
          // Keep the browser's Host and Origin headers: the backend's CSRF check
          // compares Origin with CLIENT_URL.
          changeOrigin: false,
        },
      },
    },
  }
})
