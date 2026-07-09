import crypto from 'node:crypto'
import { z } from 'zod'
import { requiredEnv } from '../_lib/env.js'
import { createSessionToken, setSessionCookie } from '../_lib/session.js'
import { hitRateLimit, hashIp, retryMessage } from '../_lib/ratelimit.js'
import { audit } from '../_lib/audit.js'
import { send, fail, serverError, methodNotAllowed, readJson, guardSameOrigin, clientIp } from '../_lib/http.js'

const loginSchema = z.object({ code: z.string().min(1).max(64) }).strict()

/**
 * Un código compartido de 4 dígitos son 10.000 combinaciones: se agotan en
 * segundos sin un límite. De ahí el bloqueo agresivo por IP (5 intentos) y el
 * cubo global, que frena un ataque repartido entre muchas IPs.
 */
const PER_IP = { max: 5, windowSeconds: 900, lockSeconds: 900 }
const GLOBAL = { max: 40, windowSeconds: 900, lockSeconds: 300 }

/** Se comparan los hashes, no los códigos: longitud fija y sin fuga por tiempo. */
function codeMatches(candidate, expected) {
  const a = crypto.createHash('sha256').update(candidate).digest()
  const b = crypto.createHash('sha256').update(expected).digest()
  return crypto.timingSafeEqual(a, b)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
  if (!guardSameOrigin(req, res)) return

  try {
    const expected = requiredEnv('ADMIN_CODE')
    const ipHash = hashIp(clientIp(req))

    for (const [bucket, limits] of [
      [`login:${ipHash}`, PER_IP],
      ['login:global', GLOBAL],
    ]) {
      const { allowed, retryAfterSeconds } = await hitRateLimit(bucket, limits)
      if (!allowed) {
        await audit('admin_login_bloqueado', { ipHash, detail: { bucket } })
        res.setHeader('Retry-After', String(retryAfterSeconds))
        return fail(res, 429, retryMessage(retryAfterSeconds))
      }
    }

    const parsed = loginSchema.safeParse(readJson(req))
    if (!parsed.success) return fail(res, 400, 'Introduce el código de acceso.')

    if (!codeMatches(parsed.data.code, expected)) {
      await audit('admin_login_fallido', { ipHash })
      return fail(res, 401, 'El código no es correcto. Revísalo e inténtalo de nuevo.')
    }

    await audit('admin_login_correcto', { ipHash })
    setSessionCookie(res, createSessionToken())
    return send(res, 200, { authenticated: true })
  } catch (error) {
    return serverError(res, error, 'admin:login')
  }
}
