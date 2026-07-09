import { hasAdminSession } from '../_lib/session.js'
import { send, methodNotAllowed } from '../_lib/http.js'

/** Solo dice si la cookie es válida. No devuelve datos ni el código. */
export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])
  return send(res, 200, { authenticated: hasAdminSession(req) })
}
