import crypto from 'node:crypto'
import { serviceClient } from './supabase.js'
import { requiredEnv } from './env.js'

/**
 * La IP nunca se almacena en claro (Ley 9: cero PII en los registros).
 * El HMAC con el secreto de sesión hace el hash no reversible por diccionario.
 */
export function hashIp(ip) {
  return crypto.createHmac('sha256', requiredEnv('ADMIN_SESSION_SECRET')).update(ip).digest('hex').slice(0, 32)
}

/**
 * Consume una unidad del cubo. Falla CERRADO: si la base de datos no responde,
 * se deniega la petición. Un limitador que se cae no es una puerta abierta.
 *
 * @returns {Promise<{allowed: boolean, retryAfterSeconds: number}>}
 */
export async function hitRateLimit(bucket, { max, windowSeconds, lockSeconds }) {
  try {
    const { data, error } = await serviceClient().rpc('hit_rate_limit', {
      p_bucket: bucket,
      p_max: max,
      p_window_seconds: windowSeconds,
      p_lock_seconds: lockSeconds,
    })
    if (error) throw error

    const row = Array.isArray(data) ? data[0] : data
    if (!row) throw new Error('hit_rate_limit no devolvió ninguna fila')

    return { allowed: row.allowed === true, retryAfterSeconds: row.retry_after_seconds ?? 0 }
  } catch (error) {
    console.error('[ratelimit] fallo, se deniega por defecto:', error)
    return { allowed: false, retryAfterSeconds: 60 }
  }
}

export function retryMessage(seconds) {
  if (seconds >= 60) {
    const minutes = Math.ceil(seconds / 60)
    return `Demasiados intentos. Vuelve a probar dentro de ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}.`
  }
  return `Demasiados intentos. Vuelve a probar dentro de ${Math.max(1, seconds)} segundos.`
}
