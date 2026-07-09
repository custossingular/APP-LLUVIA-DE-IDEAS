import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from '../components/ui/Header.jsx'
import Button, { IconButton } from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Input from '../components/ui/Input.jsx'
import Alert from '../components/ui/Alert.jsx'
import Card from '../components/ui/Card.jsx'
import Sky from '../components/Sky.jsx'
import { ArrowLeftIcon } from '../components/ui/icons.jsx'
import { api, ApiError } from '../lib/api.js'

/**
 * Esta pantalla no autoriza a nadie: solo recoge el código y se lo pasa al
 * servidor, que decide. Aquí no hay ninguna comparación contra el código real,
 * ni podría haberla: el código no vive en el navegador.
 */
export default function AdminLogin({ onAuthenticated }) {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError(null)

    if (code.trim().length === 0) {
      setError('Introduce el código de acceso.')
      return
    }

    setLoading(true)
    try {
      await api.adminLogin(code)
      onAuthenticated()
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'No hemos podido comprobar el código. Inténtalo de nuevo.',
      )
      setCode('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Sky />

      <Header
        title="Administración"
        left={
          <IconButton label="Volver" onClick={() => navigate('/')}>
            <ArrowLeftIcon />
          </IconButton>
        }
      />

      <main className="mx-auto flex max-w-form flex-col items-center px-md py-2xl">
        <Card className="w-full max-w-[420px]">
          <form onSubmit={submit} noValidate className="flex flex-col gap-lg">
            <div className="flex flex-col gap-xs">
              <h1 className="text-sectionTitle font-semibold text-ink-strong">Panel de administración</h1>
              <p className="text-body text-ink">Introduce el código de acceso para ver la nube de ideas.</p>
            </div>

            {error && <Alert tone="error">{error}</Alert>}

            <Field label="Código de acceso">
              {(field) => (
                <Input
                  {...field}
                  type="password"
                  value={code}
                  hasError={Boolean(error)}
                  inputMode="numeric"
                  autoComplete="current-password"
                  autoFocus
                  maxLength={64}
                  placeholder="••••"
                  onChange={(event) => setCode(event.target.value)}
                />
              )}
            </Field>

            <Button type="submit" fullWidth loading={loading}>
              Entrar
            </Button>
          </form>
        </Card>
      </main>
    </>
  )
}
