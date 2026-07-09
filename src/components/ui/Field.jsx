import { useId } from 'react'

/**
 * Envoltorio de campo: label visible siempre, ayuda breve y error accionable.
 * El placeholder nunca sustituye al label (§10.4, §16.1).
 */
export default function Field({ label, hint, error, optional = false, children }) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className="flex flex-col gap-xs">
      <label htmlFor={id} className="flex items-baseline justify-between gap-xs">
        <span className="text-label font-semibold text-ink-medium">{label}</span>
        {optional && <span className="text-caption font-normal text-ink-muted">Opcional</span>}
      </label>

      {hint && (
        <p id={hintId} className="text-caption text-ink-muted">
          {hint}
        </p>
      )}

      {children({
        id,
        'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
        'aria-invalid': error ? true : undefined,
        hasError: Boolean(error),
      })}

      {error && (
        <p id={errorId} role="alert" className="flex items-start gap-xxs text-caption text-error">
          <span aria-hidden="true">·</span>
          {error}
        </p>
      )}
    </div>
  )
}
