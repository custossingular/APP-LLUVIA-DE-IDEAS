import { serviceClient } from './supabase.js'

/**
 * Registra un evento de seguridad. Nunca recibe códigos, tokens ni PII en claro:
 * la IP llega ya hasheada por quien llama.
 *
 * Es best-effort a propósito: un fallo escribiendo la auditoría no debe tumbar
 * la petición, pero sí queda en los logs del servidor.
 */
export async function audit(event, { ipHash, detail } = {}) {
  try {
    const { error } = await serviceClient()
      .from('admin_audit')
      .insert({ event, ip_hash: ipHash ?? null, detail: detail ?? null })
    if (error) throw error
  } catch (error) {
    console.error('[audit] no se pudo registrar el evento', event, error)
  }
}
