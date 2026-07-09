import { useCallback, useEffect, useRef, useState } from 'react'
import { IconButton } from './ui/Button.jsx'
import Alert from './ui/Alert.jsx'
import { PlayIcon, PauseIcon, TrashIcon } from './ui/icons.jsx'
import { duration as formatDuration } from '../lib/format.js'

export const MAX_SECONDS = 120
export const MAX_BYTES = 2 * 1024 * 1024

/** Formatos que el servidor acepta. Allí se verifican los bytes reales, no la etiqueta. */
const ACCEPTED = new Set(['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg'])

/** Los móviles etiquetan el mismo contenedor de varias formas. */
const ALIASES = {
  'audio/x-m4a': 'audio/mp4',
  'audio/m4a': 'audio/mp4',
  'audio/mp3': 'audio/mpeg',
  'audio/ogg; codecs=opus': 'audio/ogg',
}

const BY_EXTENSION = {
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  mp3: 'audio/mpeg',
}

const RECORDER_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']

function pickRecorderType() {
  if (typeof MediaRecorder === 'undefined') return null
  return RECORDER_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? null
}

function normalizeType(rawType, fileName = '') {
  const base = (rawType ?? '').split(';')[0].trim().toLowerCase()
  const resolved = ALIASES[base] ?? base
  if (ACCEPTED.has(resolved)) return resolved

  const extension = fileName.split('.').pop()?.toLowerCase()
  return BY_EXTENSION[extension] ?? null
}

/** Lee la duración real del fichero. Sin ella el servidor rechaza el envío. */
function readDuration(url) {
  return new Promise((resolve) => {
    const probe = new Audio()
    probe.preload = 'metadata'
    probe.onloadedmetadata = () => {
      const seconds = probe.duration
      resolve(Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : null)
    }
    probe.onerror = () => resolve(null)
    probe.src = url
  })
}

/**
 * Graba una nota de voz o acepta un audio del teléfono.
 * `onChange` recibe { blob, url, mimeType, durationSeconds } o null.
 */
export default function AudioRecorder({ value, onChange, disabled = false }) {
  const [status, setStatus] = useState('idle')
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState(null)
  const [playing, setPlaying] = useState(false)

  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const audioRef = useRef(null)
  const fileInputRef = useRef(null)

  const releaseStream = useCallback(() => {
    recorderRef.current?.stream?.getTracks().forEach((track) => track.stop())
    recorderRef.current = null
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => () => releaseStream(), [releaseStream])
  useEffect(() => () => { if (value?.url) URL.revokeObjectURL(value.url) }, [value?.url])

  const stop = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
  }, [])

  const start = useCallback(async () => {
    setError(null)

    const mimeType = pickRecorderType()
    if (!mimeType) {
      setError('Tu navegador no permite grabar audio. Sube un archivo o escribe tu idea.')
      return
    }

    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError('No hemos podido acceder al micrófono. Permite el acceso en tu navegador o sube un audio.')
      return
    }

    // Opus a 32 kbps: dos minutos caben de sobra en el límite de 2 MB del servidor.
    const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 })
    recorderRef.current = recorder
    chunksRef.current = []

    const startedAt = Date.now()

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data)
    }

    recorder.onstop = () => {
      const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000))
      const blob = new Blob(chunksRef.current, { type: mimeType })
      releaseStream()

      if (blob.size === 0) {
        setError('La grabación ha salido vacía. Vuelve a intentarlo.')
        setStatus('idle')
        return
      }

      onChange({
        blob,
        url: URL.createObjectURL(blob),
        mimeType: mimeType.split(';')[0].trim(),
        durationSeconds: Math.min(seconds, MAX_SECONDS),
      })
      setStatus('recorded')
    }

    recorder.start()
    setStatus('recording')
    setElapsed(0)

    timerRef.current = setInterval(() => {
      const seconds = Math.round((Date.now() - startedAt) / 1000)
      setElapsed(seconds)
      if (seconds >= MAX_SECONDS) stop()
    }, 250)
  }, [onChange, releaseStream, stop])

  const pickFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = '' // Permite volver a elegir el mismo fichero.
    if (!file) return

    setError(null)

    const mimeType = normalizeType(file.type, file.name)
    if (!mimeType) {
      setError('Ese formato no nos sirve. Sube un audio en m4a, mp3, ogg o webm.')
      return
    }

    if (file.size > MAX_BYTES) {
      setError('El audio pesa más de 2 MB. Sube uno más corto o grábalo aquí mismo.')
      return
    }

    const url = URL.createObjectURL(file)
    const seconds = await readDuration(url)

    if (seconds === null) {
      URL.revokeObjectURL(url)
      setError('No hemos podido leer ese audio. Prueba con otro archivo o grábalo aquí mismo.')
      return
    }

    if (seconds > MAX_SECONDS) {
      URL.revokeObjectURL(url)
      setError('El audio dura más de 2 minutos. Sube uno más corto o grábalo aquí mismo.')
      return
    }

    onChange({ blob: file, url, mimeType, durationSeconds: seconds })
    setStatus('recorded')
  }

  const discard = () => {
    if (value?.url) URL.revokeObjectURL(value.url)
    onChange(null)
    setStatus('idle')
    setElapsed(0)
    setPlaying(false)
  }

  const togglePlayback = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) audio.play().catch(() => setError('No hemos podido reproducir la grabación.'))
    else audio.pause()
  }

  if (status === 'recorded' && value) {
    return (
      <div className="flex flex-col gap-sm">
        <div className="flex items-center gap-sm rounded-lg border border-brand bg-brand-a07 p-sm">
          <IconButton label={playing ? 'Pausar' : 'Escuchar el audio'} onClick={togglePlayback} className="text-brand">
            {playing ? <PauseIcon /> : <PlayIcon />}
          </IconButton>

          <div className="flex-1">
            <p className="text-label font-semibold text-ink-strong">Audio listo</p>
            <p className="text-caption text-ink-muted">{formatDuration(value.durationSeconds)}</p>
          </div>

          <IconButton label="Descartar el audio" onClick={discard} disabled={disabled}>
            <TrashIcon />
          </IconButton>

          <audio
            ref={audioRef}
            src={value.url}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            className="hidden"
          />
        </div>

        {error && <Alert tone="error">{error}</Alert>}
      </div>
    )
  }

  const recording = status === 'recording'

  return (
    <div className="flex flex-col gap-sm">
      <div className="flex flex-col items-center gap-md rounded-xl border-2 border-dashed border-brand/35 px-md py-xl">
        <button
          type="button"
          disabled={disabled}
          onClick={recording ? stop : start}
          className={[
            'inline-flex h-14 items-center justify-center gap-sm rounded-pill px-xl',
            'text-cardTitle font-semibold text-white transition-colors duration-200',
            'disabled:cursor-not-allowed disabled:opacity-50',
            recording ? 'bg-error hover:bg-[#8b322b]' : 'bg-brand hover:bg-[#9d8a80] active:bg-[#8f7e75]',
          ].join(' ')}
        >
          <span
            aria-hidden="true"
            className={recording ? 'h-3 w-3 bg-white' : 'h-3 w-3 animate-pulse rounded-pill bg-white'}
          />
          {recording ? 'Detener' : 'Empezar a grabar'}
        </button>

        {recording ? (
          <div className="flex w-full max-w-[280px] flex-col items-center gap-xs">
            <p className="text-label tabular-nums text-ink-muted">
              {formatDuration(elapsed)} / {formatDuration(MAX_SECONDS)}
            </p>
            <div className="h-[3px] w-full overflow-hidden rounded-pill bg-brand-a12">
              <div
                className="h-full bg-brand transition-[width] duration-300 ease-linear"
                style={{ width: `${(elapsed / MAX_SECONDS) * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-sm px-xs py-xxs text-body text-ink-medium underline underline-offset-4 transition-colors hover:text-brand"
            >
              o subir un audio del teléfono
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.m4a,.mp3,.ogg,.webm"
              onChange={pickFile}
              className="hidden"
            />
          </>
        )}
      </div>

      {!recording && (
        <p className="text-center text-caption text-ink-muted">Hasta 2 minutos. Habla con calma.</p>
      )}

      {error && <Alert tone="error">{error}</Alert>}
    </div>
  )
}
