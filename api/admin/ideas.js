import { z } from 'zod'
import { serviceClient, AUDIO_BUCKET } from '../_lib/supabase.js'
import { guardAdmin } from '../_lib/session.js'
import { audit } from '../_lib/audit.js'
import { hashIp } from '../_lib/ratelimit.js'
import { send, fail, serverError, methodNotAllowed, readJson, guardSameOrigin, clientIp } from '../_lib/http.js'

const SIGNED_URL_SECONDS = 3600
const MAX_IDEAS = 500

const patchSchema = z
  .object({
    id: z.string().uuid(),
    status: z.enum(['nueva', 'leida', 'destacada']),
  })
  .strict()

const deleteSchema = z.object({ id: z.string().uuid() }).strict()

export default async function handler(req, res) {
  // La autorización se comprueba antes de tocar la base de datos, siempre.
  if (!guardAdmin(req, res)) return

  if (req.method === 'GET') return listIdeas(res)
  if (req.method === 'PATCH') return updateStatus(req, res)
  if (req.method === 'DELETE') return deleteIdea(req, res)
  return methodNotAllowed(res, ['GET', 'PATCH', 'DELETE'])
}

async function listIdeas(res) {
  try {
    const supabase = serviceClient()

    const { data, error } = await supabase
      .from('ideas')
      .select('id, created_at, title, description, audio_path, audio_duration_seconds, author_name, author_department, status')
      .order('created_at', { ascending: false })
      .limit(MAX_IDEAS)

    if (error) return serverError(res, error, 'admin:ideas:select')

    // El bucket es privado: cada audio se sirve con una URL firmada que caduca.
    const ideas = await Promise.all(
      data.map(async (row) => ({
        id: row.id,
        createdAt: row.created_at,
        title: row.title,
        description: row.description,
        audioUrl: row.audio_path ? await signAudio(supabase, row.audio_path) : null,
        audioDurationSeconds: row.audio_duration_seconds,
        authorName: row.author_name,
        authorDepartment: row.author_department,
        status: row.status,
      })),
    )

    return send(res, 200, { ideas, truncated: data.length === MAX_IDEAS })
  } catch (error) {
    return serverError(res, error, 'admin:ideas:list')
  }
}

async function signAudio(supabase, path) {
  const { data, error } = await supabase.storage.from(AUDIO_BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS)
  if (error) {
    console.error('[admin:ideas:sign]', error)
    return null
  }
  return data.signedUrl
}

async function updateStatus(req, res) {
  if (!guardSameOrigin(req, res)) return

  try {
    const parsed = patchSchema.safeParse(readJson(req))
    if (!parsed.success) return fail(res, 400, 'No hemos podido actualizar la idea. Recarga la página e inténtalo de nuevo.')

    const { id, status } = parsed.data
    const { error } = await serviceClient().from('ideas').update({ status }).eq('id', id)
    if (error) return serverError(res, error, 'admin:ideas:update')

    await audit('idea_estado_cambiado', { ipHash: hashIp(clientIp(req)), detail: { id, status } })
    return send(res, 200, { id, status })
  } catch (error) {
    return serverError(res, error, 'admin:ideas:patch')
  }
}

/**
 * Borrado definitivo. No hay papelera: la fila se va y el audio con ella.
 * Queda registrado en `admin_audit` quién lo hizo y qué idea era, porque un
 * borrado sin rastro es indistinguible de una filtración.
 */
async function deleteIdea(req, res) {
  if (!guardSameOrigin(req, res)) return

  try {
    const parsed = deleteSchema.safeParse(readJson(req))
    if (!parsed.success) return fail(res, 400, 'No hemos podido eliminar la idea. Recarga la página e inténtalo de nuevo.')

    const { id } = parsed.data
    const supabase = serviceClient()

    // La fila es la fuente de verdad: se borra primero y devuelve el audio asociado.
    const { data, error } = await supabase.from('ideas').delete().eq('id', id).select('title, audio_path').maybeSingle()
    if (error) return serverError(res, error, 'admin:ideas:delete')
    if (!data) return fail(res, 404, 'Esa idea ya no existe. Recarga la página.')

    await audit('idea_eliminada', { ipHash: hashIp(clientIp(req)), detail: { id, title: data.title } })

    // Si el objeto no se va, queda huérfano pero inalcanzable. Se registra y sigue.
    if (data.audio_path) {
      const { error: removeError } = await supabase.storage.from(AUDIO_BUCKET).remove([data.audio_path])
      if (removeError) console.error('[admin:ideas:delete] audio huérfano', data.audio_path, removeError)
    }

    return send(res, 200, { id })
  } catch (error) {
    return serverError(res, error, 'admin:ideas:delete')
  }
}
