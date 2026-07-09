import crypto from 'node:crypto'
import { requiredEnv, isProduction } from './env.js'

/**
 * Sesión de administrador: cookie HttpOnly firmada con HMAC-SHA256.
 *
 * El token no va a localStorage: un solo XSS (propio o de una dependencia npm)
 * se llevaría todas las sesiones. Una cookie HttpOnly no la lee el JavaScript.
 *
 * El prefijo __Host- ata la cookie a este host exacto, sin Domain y con Path=/.
 * En desarrollo se omite porque exige Secure y no todos los navegadores lo
 * aceptan sobre http://localhost.
 */
const COOKIE_NAME = isProduction ? '__Host-bonho_admin' : 'bonho_admin'
const SESSION_SECONDS = 8 * 60 * 60 // Una jornada.

function sign(payload) {
  return crypto.createHmac('sha256', requiredEnv('ADMIN_SESSION_SECRET')).update(payload).digest('base64url')
}

function timingSafeEqual(a, b) {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export function createSessionToken() {
  const payload = Buffer.from(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
      jti: crypto.randomUUID(),
    }),
  ).toString('base64url')

  return `${payload}.${sign(payload)}`
}

/** Devuelve true solo si la firma es válida Y la sesión no ha caducado. */
export function isValidSessionToken(token) {
  if (typeof token !== 'string') return false

  const parts = token.split('.')
  if (parts.length !== 2) return false

  const [payload, signature] = parts
  if (!timingSafeEqual(signature, sign(payload))) return false

  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return typeof exp === 'number' && exp > Math.floor(Date.now() / 1000)
  } catch {
    return false
  }
}

function parseCookies(header) {
  const jar = {}
  if (!header) return jar
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index < 0) continue
    jar[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim())
  }
  return jar
}

export function hasAdminSession(req) {
  return isValidSessionToken(parseCookies(req.headers.cookie)[COOKIE_NAME])
}

export function setSessionCookie(res, token) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_SECONDS}`,
  )
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`)
}

/**
 * Guarda de autorización. Se ejecuta en el servidor, en cada petición.
 * Ocultar el botón del panel en React no es esto. Esto es lo único que cuenta.
 */
export function guardAdmin(req, res) {
  if (hasAdminSession(req)) return true
  res.setHeader('Cache-Control', 'no-store')
  res.status(401).json({ error: 'Tu sesión ha caducado. Vuelve a introducir el código de acceso.' })
  return false
}

export { SESSION_SECONDS }
