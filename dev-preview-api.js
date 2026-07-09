/* ══════════════════════════════════════════════════════════════════════════
 *  ⚠️  MODO PREVISUALIZACIÓN — SOLO DESARROLLO  ⚠️
 *
 *  Backend falso, en memoria, para poder recorrer la app sin Supabase.
 *
 *  POR QUÉ ESTO NO ES UNA PUERTA TRASERA
 *  ─────────────────────────────────────
 *  1. Este fichero solo lo importa `vite.config.js`, y solo se ejecuta desde el
 *     middleware de `vite dev`. Vercel compila con `vite build`, que jamás
 *     arranca ese middleware. Este código NO existe en producción.
 *  2. No está en `src/`: no entra en el bundle del navegador.
 *  3. Se autodesactiva en cuanto SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY
 *     tienen valor. A partir de ahí manda `api/`, el de verdad.
 *  4. No toca ni una línea de `api/`. Las guardas reales siguen intactas.
 *
 *  Los datos viven en memoria: al reiniciar el servidor, desaparecen.
 * ══════════════════════════════════════════════════════════════════════════ */

import crypto from 'node:crypto'

const SESSION_COOKIE = 'bonho_admin_preview'
const SESSION_VALUE = 'previsualizacion'

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString()

const ideas = [
  {
    id: crypto.randomUUID(),
    createdAt: minutesAgo(9),
    title: 'Un canal para los "esto se podría hacer mejor"',
    description:
      'Muchas ideas se quedan en el pasillo. Propongo que cada viernes dediquemos quince minutos a recogerlas.\n\n¿Qué problema resuelve?\nLas mejores observaciones vienen de quien hace el trabajo a diario, y ahora no tienen dónde aterrizar.',
    audioUrl: null,
    audioDurationSeconds: null,
    authorName: 'Marta Ibáñez',
    authorDepartment: 'Operaciones',
    status: 'nueva',
  },
  {
    id: crypto.randomUUID(),
    createdAt: minutesAgo(170),
    title: 'Reutilizar el packaging de las devoluciones',
    description:
      'La mayoría de cajas que vuelven están intactas. Con una revisión rápida podrían entrar otra vez en circulación.',
    audioUrl: null,
    audioDurationSeconds: null,
    authorName: null,
    authorDepartment: null,
    status: 'destacada',
  },
  {
    id: crypto.randomUUID(),
    createdAt: minutesAgo(1580),
    title: 'Onboarding en vídeo para los primeros tres días',
    description:
      'A los que entramos este año nos habría ahorrado muchas preguntas repetidas. Cinco vídeos cortos bastarían.',
    audioUrl: null,
    audioDurationSeconds: null,
    authorName: 'Diego Serrano',
    authorDepartment: 'Personas',
    status: 'leida',
  },
  {
    id: crypto.randomUUID(),
    createdAt: minutesAgo(4400),
    title: 'Medir cuánto tarda un pedido de verdad',
    description:
      'Damos un plazo estimado, pero nadie mide el real. Si lo supiéramos podríamos prometer mejor y fallar menos.',
    audioUrl: null,
    audioDurationSeconds: null,
    authorName: null,
    authorDepartment: 'Logística',
    status: 'nueva',
  },
]

export function isPreviewMode() {
  return !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY
}

export function previewBanner() {
  return [
    '',
    '  ┌───────────────────────────────────────────────────────────────┐',
    '  │  MODO PREVISUALIZACIÓN                                        │',
    '  │                                                               │',
    '  │  Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local│',
    '  │  Las ideas se guardan EN MEMORIA y se pierden al reiniciar.   │',
    '  │  Código de admin: el de ADMIN_CODE (por defecto 1234).        │',
    '  │                                                               │',
    '  │  Esto solo ocurre en `vite dev`. En Vercel no existe.         │',
    '  └───────────────────────────────────────────────────────────────┘',
    '',
  ].join('\n')
}

const json = (res, status, body) => {
  res.setHeader('Cache-Control', 'no-store')
  res.status(status).json(body)
}

/** Mismo contrato que el servidor real: sin la cabecera propia, no se pasa. */
const sameOrigin = (req) => req.headers['x-requested-with'] === 'bonho-app'

const hasSession = (req) => (req.headers.cookie ?? '').includes(`${SESSION_COOKIE}=${SESSION_VALUE}`)

/** @returns {Promise<boolean>} true si la petición ha sido atendida aquí. */
export async function handlePreviewRequest(route, req, res) {
  if (route === 'keep-alive') {
    json(res, 200, { ok: true, preview: true, at: new Date().toISOString() })
    return true
  }

  if (route === 'ideas' && req.method === 'POST') {
    if (!sameOrigin(req)) return json(res, 403, { error: 'Petición no permitida.' }), true

    const body = req.body ?? {}
    const title = String(body.title ?? '').trim()

    if (title.length < 3) {
      return json(res, 400, { error: 'El título necesita al menos 3 caracteres.', field: 'title' }), true
    }
    if (!body.description && !body.audio) {
      return json(res, 400, { error: 'Escribe tu idea o grábala en voz alta.', field: 'description' }), true
    }

    const id = crypto.randomUUID()
    ideas.unshift({
      id,
      createdAt: new Date().toISOString(),
      title,
      description: body.description ?? null,
      // En memoria no hay Storage: el audio se devuelve como data URL.
      audioUrl: body.audio ? `data:${body.audio.mimeType};base64,${body.audio.base64}` : null,
      audioDurationSeconds: body.audio?.durationSeconds ?? null,
      authorName: body.authorName ?? null,
      authorDepartment: body.authorDepartment ?? null,
      status: 'nueva',
    })

    json(res, 201, { id })
    return true
  }

  if (route === 'admin/session' && req.method === 'GET') {
    json(res, 200, { authenticated: hasSession(req) })
    return true
  }

  if (route === 'admin/login' && req.method === 'POST') {
    if (!sameOrigin(req)) return json(res, 403, { error: 'Petición no permitida.' }), true

    const expected = process.env.ADMIN_CODE ?? '1234'
    if (String(req.body?.code ?? '') !== expected) {
      return json(res, 401, { error: 'El código no es correcto. Revísalo e inténtalo de nuevo.' }), true
    }

    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${SESSION_VALUE}; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800`)
    json(res, 200, { authenticated: true })
    return true
  }

  if (route === 'admin/logout' && req.method === 'POST') {
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`)
    json(res, 200, { authenticated: false })
    return true
  }

  if (route === 'admin/ideas') {
    if (!hasSession(req)) {
      return json(res, 401, { error: 'Tu sesión ha caducado. Vuelve a introducir el código de acceso.' }), true
    }

    if (req.method === 'GET') {
      json(res, 200, { ideas, truncated: false })
      return true
    }

    if (req.method === 'PATCH') {
      if (!sameOrigin(req)) return json(res, 403, { error: 'Petición no permitida.' }), true

      const idea = ideas.find((item) => item.id === req.body?.id)
      if (!idea) return json(res, 400, { error: 'No hemos podido actualizar la idea.' }), true

      idea.status = req.body.status
      json(res, 200, { id: idea.id, status: idea.status })
      return true
    }

    if (req.method === 'DELETE') {
      if (!sameOrigin(req)) return json(res, 403, { error: 'Petición no permitida.' }), true

      const index = ideas.findIndex((item) => item.id === req.body?.id)
      if (index === -1) return json(res, 404, { error: 'Esa idea ya no existe. Recarga la página.' }), true

      const [removed] = ideas.splice(index, 1)
      json(res, 200, { id: removed.id })
      return true
    }
  }

  return false
}
