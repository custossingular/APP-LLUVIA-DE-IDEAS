import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from '../components/ui/Header.jsx'
import Button, { IconButton } from '../components/ui/Button.jsx'
import Card from '../components/ui/Card.jsx'
import Badge, { FilterChip } from '../components/ui/Badge.jsx'
import Input from '../components/ui/Input.jsx'
import Alert from '../components/ui/Alert.jsx'
import Modal from '../components/ui/Modal.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { IdeaCardSkeleton } from '../components/ui/Skeleton.jsx'
import IdeaCloud from '../components/IdeaCloud.jsx'
import Sky from '../components/Sky.jsx'
import {
  CloudIcon,
  InboxIcon,
  ListIcon,
  LogoutIcon,
  MicIcon,
  SearchIcon,
  StarIcon,
  CheckIcon,
  TrashIcon,
} from '../components/ui/icons.jsx'
import { api, ApiError } from '../lib/api.js'
import { relativeDate, fullDate, duration } from '../lib/format.js'

const FILTERS = [
  { key: 'todas', label: 'Todas', matches: () => true },
  { key: 'nuevas', label: 'Nuevas', matches: (idea) => idea.status === 'nueva' },
  { key: 'destacadas', label: 'Destacadas', matches: (idea) => idea.status === 'destacada' },
  { key: 'audio', label: 'Con audio', matches: (idea) => Boolean(idea.audioUrl) },
]

const STATUS_LABEL = { nueva: 'Nueva', leida: 'Leída', destacada: 'Destacada' }
const STATUS_TONE = { nueva: 'soft', leida: 'neutral', destacada: 'strong' }

export default function AdminPanel({ onSignedOut }) {
  const navigate = useNavigate()

  const [ideas, setIdeas] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [truncated, setTruncated] = useState(false)

  const [view, setView] = useState('nube')
  const [filter, setFilter] = useState('todas')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      const data = await api.adminIdeas()
      setIdeas(data.ideas)
      setTruncated(data.truncated)
      setStatus('ready')
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) return onSignedOut()
      setError(
        caught instanceof ApiError ? caught.message : 'No hemos podido cargar las ideas. Inténtalo de nuevo.',
      )
      setStatus('error')
    }
  }, [onSignedOut])

  useEffect(() => {
    load()
  }, [load])

  const signOut = async () => {
    try {
      await api.adminLogout()
    } finally {
      onSignedOut()
      navigate('/')
    }
  }

  const changeStatus = async (idea, next) => {
    const previous = idea.status
    // Optimista: la interfaz responde ya y se revierte si el servidor dice que no.
    setIdeas((current) => current.map((item) => (item.id === idea.id ? { ...item, status: next } : item)))
    setSelected((current) => (current?.id === idea.id ? { ...current, status: next } : current))

    try {
      await api.updateIdeaStatus(idea.id, next)
    } catch (caught) {
      setIdeas((current) => current.map((item) => (item.id === idea.id ? { ...item, status: previous } : item)))
      setSelected((current) => (current?.id === idea.id ? { ...current, status: previous } : current))
      if (caught instanceof ApiError && caught.status === 401) return onSignedOut()
      setError('No hemos podido actualizar la idea. Inténtalo de nuevo.')
    }
  }

  /** Un borrado no se hace de forma optimista: primero confirma el servidor. */
  const removeIdea = async (idea) => {
    setDeleting(true)
    setError(null)

    try {
      await api.deleteIdea(idea.id)
      setIdeas((current) => current.filter((item) => item.id !== idea.id))
      setSelected(null)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) return onSignedOut()
      setError(
        caught instanceof ApiError ? caught.message : 'No hemos podido eliminar la idea. Inténtalo de nuevo.',
      )
    } finally {
      setDeleting(false)
    }
  }

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matchesFilter = FILTERS.find((f) => f.key === filter).matches

    return ideas.filter((idea) => {
      if (!matchesFilter(idea)) return false
      if (!needle) return true
      return [idea.title, idea.description, idea.authorName, idea.authorDepartment]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(needle))
    })
  }, [ideas, filter, query])

  const newCount = ideas.filter((idea) => idea.status === 'nueva').length

  return (
    <>
      <Sky />

      <Header
        title="Nube de ideas"
        right={
          <IconButton label="Cerrar sesión" onClick={signOut}>
            <LogoutIcon />
          </IconButton>
        }
      />

      <main className="mx-auto max-w-content px-md py-lg">
        <div className="flex flex-col gap-lg">
          <div className="flex flex-col gap-xs">
            <h1 className="text-sectionTitle font-semibold text-ink-strong tablet:text-sectionTitleLg">
              Lo que piensa el equipo
            </h1>
            <p className="text-body text-ink">
              {status === 'ready' ? (
                <>
                  {ideas.length} {ideas.length === 1 ? 'idea recogida' : 'ideas recogidas'}
                  {newCount > 0 && (
                    <>
                      {' · '}
                      <span className="font-semibold text-ink-strong">{newCount} sin leer</span>
                    </>
                  )}
                </>
              ) : (
                'Recogiendo lo que ha llegado a la nube…'
              )}
            </p>
          </div>

          {error && <Alert tone="error">{error}</Alert>}

          {truncated && (
            <Alert tone="info">
              Mostramos las 500 ideas más recientes. Las anteriores siguen guardadas.
            </Alert>
          )}

          <div className="flex flex-col gap-sm">
            <label className="relative block">
              <span className="sr-only">Buscar entre las ideas</span>
              <SearchIcon
                size={18}
                className="pointer-events-none absolute left-sm top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <Input
                type="search"
                value={query}
                placeholder="Buscar por título, autor o departamento"
                className="pl-[42px]"
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-sm">
              <div className="flex flex-wrap gap-xs">
                {FILTERS.map((item) => (
                  <FilterChip key={item.key} active={filter === item.key} onClick={() => setFilter(item.key)}>
                    {item.label}
                  </FilterChip>
                ))}
              </div>

              <div className="flex gap-xxs rounded-pill border border-hairline bg-white p-xxs">
                <ViewTab active={view === 'nube'} icon={<CloudIcon size={18} />} onClick={() => setView('nube')}>
                  Nube
                </ViewTab>
                <ViewTab active={view === 'lista'} icon={<ListIcon size={18} />} onClick={() => setView('lista')}>
                  Lista
                </ViewTab>
              </div>
            </div>
          </div>

          {status === 'loading' && (
            <div className="flex flex-col gap-md">
              {[0, 1, 2].map((key) => (
                <IdeaCardSkeleton key={key} />
              ))}
            </div>
          )}

          {status === 'error' && (
            <EmptyState
              icon={<InboxIcon size={28} />}
              title="No hemos podido cargar las ideas"
              description="Puede que se haya cortado la conexión. Vuelve a intentarlo en un momento."
              action={<Button onClick={load}>Reintentar</Button>}
            />
          )}

          {status === 'ready' && ideas.length === 0 && (
            <EmptyState
              icon={<CloudIcon size={28} />}
              title="Aún no hay ideas"
              description="Cuando alguien del equipo comparta una idea, aparecerá aquí. La nube está lista y esperando."
            />
          )}

          {status === 'ready' && ideas.length > 0 && visible.length === 0 && (
            <EmptyState
              icon={<SearchIcon size={28} />}
              title="Ninguna idea coincide"
              description="Prueba con otras palabras o quita los filtros para ver todo lo que ha llegado."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery('')
                    setFilter('todas')
                  }}
                >
                  Quitar filtros
                </Button>
              }
            />
          )}

          {status === 'ready' &&
            visible.length > 0 &&
            (view === 'nube' ? (
              <IdeaCloud ideas={visible} onSelect={setSelected} />
            ) : (
              <ul className="flex flex-col gap-md">
                {visible.map((idea) => (
                  <li key={idea.id}>
                    {/* Un <button> solo admite contenido de frase: nada de <h2> ni <p> dentro. */}
                    <Card as="button" type="button" interactive onClick={() => setSelected(idea)} className="w-full">
                      <span className="flex items-start justify-between gap-md">
                        <span className="flex min-w-0 flex-col gap-xxs">
                          <span className="flex items-center gap-xs text-caption text-ink-muted">
                            {relativeDate(idea.createdAt)}
                            {idea.authorName && <span>· {idea.authorName}</span>}
                            {idea.authorDepartment && <span>· {idea.authorDepartment}</span>}
                          </span>
                          <span className="text-cardTitle font-semibold text-ink-strong">{idea.title}</span>
                        </span>

                        <Badge tone={STATUS_TONE[idea.status]}>{STATUS_LABEL[idea.status]}</Badge>
                      </span>

                      {idea.description && (
                        <span className="mt-xs line-clamp-2 block text-body text-ink">{idea.description}</span>
                      )}

                      {idea.audioUrl && (
                        <span className="mt-sm flex items-center gap-xxs text-caption font-semibold text-brand">
                          <MicIcon size={14} />
                          Nota de voz · {duration(idea.audioDurationSeconds)}
                        </span>
                      )}
                    </Card>
                  </li>
                ))}
              </ul>
            ))}
        </div>
      </main>

      <IdeaDetail
        idea={selected}
        deleting={deleting}
        onClose={() => setSelected(null)}
        onChangeStatus={changeStatus}
        onDelete={removeIdea}
      />
    </>
  )
}

function ViewTab({ active, icon, children, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        'flex h-9 items-center gap-xs rounded-pill px-md text-label transition-colors duration-200',
        active ? 'bg-brand-a12 font-semibold text-ink-strong' : 'font-normal text-ink-muted hover:text-ink',
      ].join(' ')}
    >
      {icon}
      {children}
    </button>
  )
}

function IdeaDetail({ idea, deleting, onClose, onChangeStatus, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const ideaId = idea?.id

  // Al abrir otra idea, la confirmación de borrado vuelve a su sitio.
  useEffect(() => {
    setConfirming(false)
  }, [ideaId])

  if (!idea) return <Modal open={false} onClose={onClose} title="" />

  const author = idea.authorName ?? 'Anónimo'
  const isFeatured = idea.status === 'destacada'

  const footer = confirming ? (
    <div className="flex flex-col gap-sm">
      <p className="text-label text-ink">
        Esta idea se borrará para siempre, junto a su audio. No se puede deshacer.
      </p>

      <div className="flex flex-col gap-xs tablet:flex-row">
        <Button variant="danger" fullWidth loading={deleting} icon={<TrashIcon size={18} />} onClick={() => onDelete(idea)}>
          Eliminar definitivamente
        </Button>

        <Button variant="ghost" fullWidth disabled={deleting} onClick={() => setConfirming(false)}>
          Cancelar
        </Button>
      </div>
    </div>
  ) : (
    <div className="flex flex-col gap-xs">
      <div className="flex flex-col gap-xs tablet:flex-row">
        <Button
          variant={isFeatured ? 'primary' : 'secondary'}
          fullWidth
          icon={<StarIcon size={18} filled={isFeatured} />}
          onClick={() => onChangeStatus(idea, isFeatured ? 'leida' : 'destacada')}
        >
          {isFeatured ? 'Quitar de destacadas' : 'Destacar idea'}
        </Button>

        {idea.status === 'nueva' && (
          <Button variant="ghost" fullWidth icon={<CheckIcon size={18} />} onClick={() => onChangeStatus(idea, 'leida')}>
            Marcar como leída
          </Button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="mx-auto flex items-center gap-xxs rounded-sm px-sm py-xs text-label font-semibold text-error transition-colors hover:bg-error-soft"
      >
        <TrashIcon size={16} />
        Eliminar idea
      </button>
    </div>
  )

  return (
    <Modal open onClose={onClose} title={idea.title} footer={footer}>
      <div className="flex flex-col gap-md">
        <div className="flex flex-wrap items-center gap-xs">
          <Badge tone={STATUS_TONE[idea.status]}>{STATUS_LABEL[idea.status]}</Badge>
          {idea.authorDepartment && <Badge tone="neutral">{idea.authorDepartment}</Badge>}
        </div>

        <p className="text-caption text-ink-muted">
          {author} · {fullDate(idea.createdAt)}
        </p>

        {idea.description && <p className="whitespace-pre-wrap text-body text-ink">{idea.description}</p>}

        {idea.audioUrl && (
          <div className="flex flex-col gap-xs rounded-lg border border-edge bg-canvas p-sm">
            <p className="flex items-center gap-xxs text-label font-semibold text-ink-medium">
              <MicIcon size={16} className="text-brand" />
              Nota de voz · {duration(idea.audioDurationSeconds)}
            </p>
            {/* URL firmada por el servidor, con caducidad. El bucket es privado. */}
            <audio controls preload="none" src={idea.audioUrl} className="w-full">
              Tu navegador no puede reproducir esta grabación.
            </audio>
          </div>
        )}
      </div>
    </Modal>
  )
}
