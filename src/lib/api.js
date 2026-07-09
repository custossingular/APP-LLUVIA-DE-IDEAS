/**
 * Cliente HTTP hacia nuestras propias funciones serverless.
 * No hay ningún SDK de Supabase aquí, ni ninguna clave. A propósito.
 */

const HEADERS = {
  'content-type': 'application/json',
  // Cabecera propia: un formulario cross-site no puede fabricarla sin CORS.
  'x-requested-with': 'bonho-app',
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.field = data?.field ?? null
  }
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(path, { credentials: 'same-origin', ...options })
  } catch {
    throw new ApiError('No hemos podido conectar. Revisa tu conexión e inténtalo de nuevo.', 0)
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    /* Respuesta sin cuerpo JSON: nos quedamos con el status. */
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error ?? 'Algo no ha ido bien. Inténtalo de nuevo en unos segundos.',
      response.status,
      data,
    )
  }

  return data
}

export const api = {
  createIdea: (payload) => request('/api/ideas', { method: 'POST', headers: HEADERS, body: JSON.stringify(payload) }),

  adminSession: () => request('/api/admin/session'),

  adminLogin: (code) =>
    request('/api/admin/login', { method: 'POST', headers: HEADERS, body: JSON.stringify({ code }) }),

  adminLogout: () => request('/api/admin/logout', { method: 'POST', headers: HEADERS }),

  adminIdeas: () => request('/api/admin/ideas'),

  updateIdeaStatus: (id, status) =>
    request('/api/admin/ideas', { method: 'PATCH', headers: HEADERS, body: JSON.stringify({ id, status }) }),

  deleteIdea: (id) =>
    request('/api/admin/ideas', { method: 'DELETE', headers: HEADERS, body: JSON.stringify({ id }) }),
}
