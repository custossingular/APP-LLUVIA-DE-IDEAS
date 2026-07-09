import fs from 'node:fs'
import path from 'node:path'
import { isPreviewMode, previewBanner, handlePreviewRequest } from './dev-preview-api.js'

/**
 * Ejecuta las funciones de `api/` durante `vite dev` con la misma firma que usa
 * Vercel en producción (`export default (req, res) => {}`), para que el código de
 * servidor sea idéntico en ambos entornos y no haya un "solo falla en producción".
 *
 * Si faltan las claves de Supabase, delega antes en el backend de
 * previsualización (`dev-preview-api.js`). Nada de esto se ejecuta en Vercel:
 * `configureServer` solo existe en el servidor de desarrollo.
 */
export function devApi() {
  return {
    name: 'bonho-dev-api',
    configureServer(server) {
      if (isPreviewMode()) server.config.logger.warn(previewBanner())

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()

        const url = new URL(req.url, 'http://localhost')
        const route = url.pathname.slice('/api/'.length)
        // Bloquea travesía de rutas: solo se resuelven ficheros dentro de api/.
        if (!/^[a-z0-9/_-]+$/i.test(route) || route.includes('..')) return next()

        req.query = Object.fromEntries(url.searchParams)
        req.body = await readBody(req)
        shimResponse(res)

        try {
          if (isPreviewMode() && (await handlePreviewRequest(route, req, res))) return

          const file = path.join(server.config.root, 'api', `${route}.js`)
          if (!fs.existsSync(file)) return next()

          const mod = await server.ssrLoadModule(`/api/${route}.js`)
          await mod.default(req, res)
        } catch (error) {
          server.config.logger.error(`[api] ${route}: ${error?.stack ?? error}`)
          if (!res.writableEnded) res.status(500).json({ error: 'Error interno.' })
        }
      })
    },
  }
}

function readBody(req) {
  return new Promise((resolve) => {
    if (req.method === 'GET' || req.method === 'HEAD') return resolve(undefined)
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve(undefined)
      if (req.headers['content-type']?.includes('application/json')) {
        try {
          return resolve(JSON.parse(raw))
        } catch {
          return resolve(undefined)
        }
      }
      resolve(raw)
    })
    req.on('error', () => resolve(undefined))
  })
}

function shimResponse(res) {
  res.status = (code) => {
    res.statusCode = code
    return res
  }
  res.json = (payload) => {
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.end(JSON.stringify(payload))
    return res
  }
  res.send = (payload) => {
    res.end(payload)
    return res
  }
}
