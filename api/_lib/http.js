/** Utilidades de petición/respuesta comunes a todas las funciones de /api. */

export function send(res, status, payload) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  return res.status(status).json(payload)
}

/** Error para el cliente: mensaje accionable, cero detalles del backend. */
export function fail(res, status, message, extra = {}) {
  return send(res, status, { error: message, ...extra })
}

/** Error inesperado: el detalle se queda en los logs del servidor. */
export function serverError(res, error, context) {
  console.error(`[${context}]`, error)
  return fail(res, 500, 'Algo no ha ido bien por nuestra parte. Inténtalo de nuevo en unos minutos.')
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '))
  return fail(res, 405, 'Método no permitido.')
}

/** El body llega ya parseado en Vercel; en dev lo parsea el plugin de Vite. */
export function readJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body)
    } catch {
      return null
    }
  }
  return null
}

/**
 * Defensa CSRF en dos capas, ambas obligatorias:
 *   1. El Origin, cuando el navegador lo envía, debe coincidir con el host.
 *   2. Una cabecera propia que un formulario cross-site no puede fabricar sin
 *      un preflight CORS que nunca autorizamos (no hay cabeceras CORS).
 * Se combina con SameSite=Lax en la cookie de sesión.
 */
export function isSameOriginRequest(req) {
  if (req.headers['x-requested-with'] !== 'bonho-app') return false

  const origin = req.headers.origin
  if (!origin) return true // Navegación normal o cliente sin Origin; SameSite ya protege.

  const host = req.headers['x-forwarded-host'] ?? req.headers.host
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export function guardSameOrigin(req, res) {
  if (isSameOriginRequest(req)) return true
  fail(res, 403, 'Petición no permitida.')
  return false
}

/** Primera IP de la cadena de proxies de Vercel. */
export function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length > 0) return forwarded.split(',')[0].trim()
  return req.socket?.remoteAddress ?? 'desconocida'
}
