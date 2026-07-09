import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from '../components/ui/Header.jsx'
import Button, { IconButton } from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Input, { Textarea } from '../components/ui/Input.jsx'
import Alert from '../components/ui/Alert.jsx'
import AudioRecorder from '../components/AudioRecorder.jsx'
import ModeChoice from '../components/ModeChoice.jsx'
import CloudLaunch, { LAUNCH_MS, LAUNCH_MS_REDUCED } from '../components/CloudLaunch.jsx'
import Sky from '../components/Sky.jsx'
import { ArrowLeftIcon, CloudUploadIcon } from '../components/ui/icons.jsx'
import { api, ApiError } from '../lib/api.js'

const TITLE_MAX = 120
const ANSWER_MAX = 1800

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** El audio viaja en base64 dentro del JSON; el servidor verifica los bytes reales. */
async function encodeAudio(audio) {
  const bytes = new Uint8Array(await audio.blob.arrayBuffer())
  const CHUNK = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK))
  }
  return { base64: btoa(binary), mimeType: audio.mimeType, durationSeconds: audio.durationSeconds }
}

export default function NewIdea() {
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [mode, setMode] = useState(null)
  const [proposal, setProposal] = useState('')
  const [problem, setProblem] = useState('')
  const [audio, setAudio] = useState(null)
  const [signing, setSigning] = useState(false)
  const [authorName, setAuthorName] = useState('')
  const [authorDepartment, setAuthorDepartment] = useState('')

  const [launching, setLaunching] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)

  const validate = () => {
    const next = {}
    if (title.trim().length < 3) next.title = 'Dale un título de al menos 3 caracteres.'
    if (!mode) next.mode = 'Elige cómo quieres contárnosla.'
    if (mode === 'escribir' && proposal.trim().length === 0) next.proposal = 'Cuéntanos qué propones.'
    if (mode === 'grabar' && !audio) next.audio = 'Graba tu idea o sube un audio del teléfono.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  /** Las dos respuestas escritas se guardan como un solo texto legible. */
  const composeDescription = () => {
    if (mode !== 'escribir') return null
    const parts = [proposal.trim()]
    if (problem.trim()) parts.push(`¿Qué problema resuelve?\n${problem.trim()}`)
    return parts.join('\n\n')
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError(null)
    if (!validate()) return

    setLaunching(true)
    const startedAt = Date.now()

    try {
      await api.createIdea({
        title: title.trim(),
        description: composeDescription(),
        authorName: authorName.trim() || null,
        authorDepartment: authorDepartment.trim() || null,
        audio: mode === 'grabar' && audio ? await encodeAudio(audio) : null,
      })
    } catch (error) {
      setLaunching(false)
      setFormError(
        error instanceof ApiError
          ? error.message
          : 'No hemos podido guardar tu idea. Revisa los campos e inténtalo de nuevo.',
      )
      return
    }

    // La nube termina de subir aunque el servidor haya respondido antes.
    const total = prefersReducedMotion() ? LAUNCH_MS_REDUCED : LAUNCH_MS
    await wait(Math.max(0, total - (Date.now() - startedAt)))
    navigate('/enviada', { replace: true })
  }

  if (launching) return <CloudLaunch title={title.trim()} />

  return (
    <>
      <Sky />

      <Header
        title="Tu idea"
        left={
          <IconButton label="Volver" onClick={() => navigate('/')}>
            <ArrowLeftIcon />
          </IconButton>
        }
      />

      <main className="mx-auto max-w-form px-md py-lg">
        <form onSubmit={submit} noValidate className="flex flex-col gap-xl">
          <p className="text-body text-ink">
            Puedes enviarla de forma anónima. Solo pedimos tu nombre si quieres que te contemos en qué queda.
          </p>

          {formError && <Alert tone="error">{formError}</Alert>}

          <section className="flex flex-col gap-md">
            <StepTitle number={1}>¿Cuál es tu idea?</StepTitle>

            <Field label="Título" error={errors.title} hint={`${title.length} de ${TITLE_MAX} caracteres`}>
              {(field) => (
                <Input
                  {...field}
                  value={title}
                  maxLength={TITLE_MAX}
                  autoComplete="off"
                  placeholder="En pocas palabras, ¿qué propones?"
                  onChange={(event) => setTitle(event.target.value)}
                />
              )}
            </Field>
          </section>

          <section className="flex flex-col gap-md">
            <StepTitle number={2}>¿Cómo quieres contarlo?</StepTitle>

            <ModeChoice value={mode} onChange={setMode} />

            {errors.mode && (
              <p role="alert" className="text-caption text-error">
                {errors.mode}
              </p>
            )}

            {mode === 'escribir' && (
              <div className="flex flex-col gap-md pt-xs">
                <Field label="¿Qué propones?" error={errors.proposal}>
                  {(field) => (
                    <Textarea
                      {...field}
                      value={proposal}
                      maxLength={ANSWER_MAX}
                      rows={5}
                      placeholder="Cuéntanoslo como se lo contarías a un compañero."
                      onChange={(event) => setProposal(event.target.value)}
                    />
                  )}
                </Field>

                <Field label="¿Qué problema resuelve?" optional>
                  {(field) => (
                    <Textarea
                      {...field}
                      value={problem}
                      maxLength={ANSWER_MAX}
                      rows={3}
                      placeholder="¿A quién ayuda? ¿Qué mejoraría?"
                      onChange={(event) => setProblem(event.target.value)}
                    />
                  )}
                </Field>
              </div>
            )}

            {mode === 'grabar' && (
              <div className="pt-xs">
                <Field label="Tu nota de voz" error={errors.audio}>
                  {() => <AudioRecorder value={audio} onChange={setAudio} />}
                </Field>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-md">
            <StepTitle number={3}>¿Quién la envía?</StepTitle>

            {signing ? (
              <div className="flex flex-col gap-sm">
                <Field label="Tu nombre" optional>
                  {(field) => (
                    <Input
                      {...field}
                      value={authorName}
                      maxLength={80}
                      autoComplete="name"
                      placeholder="Cómo te llamas"
                      onChange={(event) => setAuthorName(event.target.value)}
                    />
                  )}
                </Field>

                <Field label="Departamento" optional>
                  {(field) => (
                    <Input
                      {...field}
                      value={authorDepartment}
                      maxLength={80}
                      autoComplete="organization-title"
                      placeholder="Dónde trabajas"
                      onChange={(event) => setAuthorDepartment(event.target.value)}
                    />
                  )}
                </Field>
              </div>
            ) : (
              <div className="flex flex-col gap-xs">
                <p className="text-body text-ink">Ahora mismo la enviarás de forma anónima.</p>
                <button
                  type="button"
                  onClick={() => setSigning(true)}
                  className="self-start rounded-sm px-sm py-xs text-label font-semibold text-brand transition-colors hover:bg-brand-a08"
                >
                  Firmar la idea
                </button>
              </div>
            )}
          </section>

          <div className="safe-bottom flex flex-col gap-sm border-t border-hairline pt-lg">
            <Button type="submit" fullWidth icon={<CloudUploadIcon />}>
              Lanzar a la nube
            </Button>
            <Button variant="ghost" fullWidth onClick={() => navigate('/')}>
              Volver
            </Button>
          </div>
        </form>
      </main>
    </>
  )
}

function StepTitle({ number, children }) {
  return (
    <h2 className="text-sectionTitle font-semibold text-ink-strong">
      <span className="text-ink-muted">{number}.</span> {children}
    </h2>
  )
}
