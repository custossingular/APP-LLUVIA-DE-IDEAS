import { useCallback, useEffect, useState } from 'react'
import AdminLogin from './AdminLogin.jsx'
import AdminPanel from './AdminPanel.jsx'
import Spinner from '../components/ui/Spinner.jsx'

/**
 * Puerta del panel. Este componente NO decide nada: pregunta al servidor si la
 * cookie de sesión es válida. Aunque alguien fuerce `authenticated = true` desde
 * la consola del navegador, /api/admin/ideas seguirá devolviendo 401.
 */
export default function Admin() {
  const [state, setState] = useState('comprobando')

  const check = useCallback(async () => {
    try {
      const { authenticated } = await (await fetch('/api/admin/session', { credentials: 'same-origin' })).json()
      setState(authenticated ? 'dentro' : 'fuera')
    } catch {
      setState('fuera')
    }
  }, [])

  useEffect(() => {
    check()
  }, [check])

  if (state === 'comprobando') {
    return (
      <div className="flex min-h-dvh items-center justify-center text-brand">
        <Spinner size={28} />
      </div>
    )
  }

  if (state === 'fuera') return <AdminLogin onAuthenticated={() => setState('dentro')} />

  return <AdminPanel onSignedOut={() => setState('fuera')} />
}
