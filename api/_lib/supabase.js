import { createClient } from '@supabase/supabase-js'
import { requiredEnv } from './env.js'

export const AUDIO_BUCKET = 'idea-audios'

/**
 * Cliente con `service_role`. Salta RLS por diseño.
 *
 * ⚠️ Este módulo vive en api/_lib/ y SOLO puede importarse desde funciones de
 * servidor. Si algún día aparece importado desde src/, la clave estará en el
 * bundle público y habrá que rotarla. `npm run build` lo verifica y aborta.
 */
export function serviceClient() {
  return createClient(requiredEnv('SUPABASE_URL'), requiredEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
