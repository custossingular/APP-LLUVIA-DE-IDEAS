import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { devApi } from './vite-dev-api.js'

export default defineConfig(({ mode }) => {
  // Las funciones de api/ leen process.env, igual que en Vercel.
  // Ninguna de estas variables lleva prefijo VITE_, así que Vite NUNCA las
  // incrusta en el bundle del navegador. Ver scripts/check-bundle.mjs.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))

  return {
    plugins: [react(), devApi()],
    build: {
      target: 'es2020',
      sourcemap: false,
    },
  }
})
