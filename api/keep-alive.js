import crypto from 'node:crypto'
import { serviceClient } from './_lib/supabase.js'
import { isProduction } from './_lib/env.js'
import { send, fail, serverError } from './_lib/http.js'

/**
 * Cron anti-inactividad: Supabase pausa los proyectos gratuitos tras ~7 días
 * sin actividad. Un ping diario lo evita.
 *
 * El endpoint NO es público: Vercel envía `Authorization: Bearer $CRON_SECRET`
 * cuando esa variable existe. En producción, sin secreto no hay ping.
 */
export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET

  if (isProduction && !secret) {
    console.error('[keep-alive] falta CRON_SECRET: el cron queda deshabilitado.')
    return fail(res, 500, 'No disponible.')
  }

  if (secret) {
    const expected = `Bearer ${secret}`
    const provided = req.headers.authorization ?? ''
    const a = crypto.createHash('sha256').update(provided).digest()
    const b = crypto.createHash('sha256').update(expected).digest()
    if (!crypto.timingSafeEqual(a, b)) return fail(res, 401, 'No autorizado.')
  }

  try {
    const { error } = await serviceClient()
      .from('keepalive')
      .update({ last_ping: new Date().toISOString() })
      .eq('id', 1)

    if (error) throw error
    return send(res, 200, { ok: true, at: new Date().toISOString() })
  } catch (error) {
    return serverError(res, error, 'keep-alive')
  }
}
