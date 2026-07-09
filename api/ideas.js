import crypto from 'node:crypto'
import { z } from 'zod'
import { serviceClient, AUDIO_BUCKET } from './_lib/supabase.js'
import { hitRateLimit, hashIp, retryMessage } from './_lib/ratelimit.js'
import { send, fail, serverError, methodNotAllowed, readJson, guardSameOrigin, clientIp } from './_lib/http.js'

const MAX_AUDIO_BYTES = 2 * 1024 * 1024 // 2 MB, igual que el límite del bucket.
const MAX_BASE64_CHARS = Math.ceil(MAX_AUDIO_BYTES * 1.4)

/**
 * Allowlist. Lo que no está aquí, no entra.
 *
 * El `content-type` que declara el cliente es una opinión suya: cada formato se
 * confirma leyendo su firma binaria. Un .php renombrado a .mp3 no pasa de aquí.
 */
const AUDIO_TYPES = {
  'audio/webm': {
    extension: 'webm',
    matches: (b) => b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])),
  },
  'audio/ogg': {
    extension: 'ogg',
    matches: (b) => b.subarray(0, 4).toString('latin1') === 'OggS',
  },
  'audio/mp4': {
    extension: 'm4a',
    matches: (b) => b.subarray(4, 8).toString('latin1') === 'ftyp',
  },
  'audio/mpeg': {
    extension: 'mp3',
    // Etiqueta ID3, o el sincronismo de trama de un MPEG audio suelto.
    matches: (b) =>
      b.subarray(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0),
  },
}

const trimmed = (max) => z.string().trim().max(max)

// La validación del navegador es experiencia de usuario. Esta es la que cuenta.
const ideaSchema = z
  .object({
    title: z.string().trim().min(3, 'El título necesita al menos 3 caracteres.').max(120),
    description: trimmed(4000).optional().nullable(),
    authorName: trimmed(80).optional().nullable(),
    authorDepartment: trimmed(80).optional().nullable(),
    audio: z
      .object({
        base64: z.string().max(MAX_BASE64_CHARS),
        mimeType: z.enum(Object.keys(AUDIO_TYPES)),
        durationSeconds: z.number().int().min(1).max(120),
      })
      .optional()
      .nullable(),
  })
  .strict()
  .refine((value) => Boolean(value.description?.length) || Boolean(value.audio), {
    message: 'Escribe tu idea o grábala en voz alta.',
    path: ['description'],
  })

const emptyToNull = (value) => (value && value.length > 0 ? value : null)

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
  if (!guardSameOrigin(req, res)) return

  try {
    const ipHash = hashIp(clientIp(req))

    // Dos cubos: uno por persona, otro global contra una avalancha distribuida.
    for (const [bucket, limits] of [
      [`idea:${ipHash}`, { max: 12, windowSeconds: 3600, lockSeconds: 3600 }],
      ['idea:global', { max: 400, windowSeconds: 3600, lockSeconds: 600 }],
    ]) {
      const { allowed, retryAfterSeconds } = await hitRateLimit(bucket, limits)
      if (!allowed) {
        res.setHeader('Retry-After', String(retryAfterSeconds))
        return fail(res, 429, retryMessage(retryAfterSeconds))
      }
    }

    const parsed = ideaSchema.safeParse(readJson(req))
    if (!parsed.success) {
      const first = parsed.error.issues[0]
      return fail(res, 400, first?.message ?? 'Revisa los campos marcados e inténtalo de nuevo.', {
        field: first?.path?.[0] ?? null,
      })
    }

    const { title, description, authorName, authorDepartment, audio } = parsed.data
    const supabase = serviceClient()

    let audioPath = null
    if (audio) {
      const bytes = Buffer.from(audio.base64, 'base64')

      if (bytes.length === 0 || bytes.length > MAX_AUDIO_BYTES) {
        return fail(res, 400, 'La grabación es demasiado larga. Prueba con un audio más corto.')
      }
      // El content-type declarado es una opinión del cliente. Verificamos los bytes.
      if (!AUDIO_TYPES[audio.mimeType].matches(bytes)) {
        return fail(res, 400, 'No hemos podido leer la grabación. Vuelve a grabarla e inténtalo de nuevo.')
      }

      audioPath = `ideas/${crypto.randomUUID()}.${AUDIO_TYPES[audio.mimeType].extension}`

      const { error: uploadError } = await supabase.storage.from(AUDIO_BUCKET).upload(audioPath, bytes, {
        contentType: audio.mimeType,
        upsert: false,
      })
      if (uploadError) return serverError(res, uploadError, 'ideas:upload')
    }

    const { data, error } = await supabase
      .from('ideas')
      .insert({
        title,
        description: emptyToNull(description),
        author_name: emptyToNull(authorName),
        author_department: emptyToNull(authorDepartment),
        audio_path: audioPath,
        audio_duration_seconds: audio?.durationSeconds ?? null,
      })
      .select('id')
      .single()

    if (error) {
      // No dejamos audios huérfanos ocupando el bucket.
      if (audioPath) await supabase.storage.from(AUDIO_BUCKET).remove([audioPath])
      return serverError(res, error, 'ideas:insert')
    }

    return send(res, 201, { id: data.id })
  } catch (error) {
    return serverError(res, error, 'ideas')
  }
}
