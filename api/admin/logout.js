import { clearSessionCookie } from '../_lib/session.js'
import { send, methodNotAllowed, guardSameOrigin } from '../_lib/http.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
  if (!guardSameOrigin(req, res)) return

  clearSessionCookie(res)
  return send(res, 200, { authenticated: false })
}
