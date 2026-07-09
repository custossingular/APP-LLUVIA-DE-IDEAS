import { CloudIcon } from './icons.jsx'

/** Header funcional (§10.1): fondo blanco, divisor fino, sin sobrecargar. */
export default function Header({ title, left = null, right = null, progress = null }) {
  return (
    <header className="sticky top-0 z-20 border-b border-hairline bg-white/95 backdrop-blur-[2px]">
      <div className="mx-auto flex h-16 max-w-content items-center gap-xs px-md">
        <div className="flex w-11 justify-start">{left}</div>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-xs">
          <CloudIcon size={18} className="shrink-0 text-brand" />
          <span className="truncate text-label font-semibold text-ink-strong">{title}</span>
        </div>

        <div className="flex w-11 justify-end">{right}</div>
      </div>

      {progress !== null && (
        <div className="h-[3px] w-full bg-brand-a12" role="presentation">
          <div
            className="h-full bg-brand transition-[width] duration-500 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
    </header>
  )
}

/** Marca de agua editorial para el pie de las pantallas. */
export function Wordmark() {
  return (
    <p className="text-center text-caption text-ink-muted">
      Bonho · <span className="italic">Lluvia de ideas</span>
    </p>
  )
}
