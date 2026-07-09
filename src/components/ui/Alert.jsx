/**
 * Mensaje de estado. Un error explica qué ocurrió y qué hacer (§13.4).
 * El color no es el único indicador: hay icono y texto (§16.1).
 */
const TONES = {
  error: { box: 'border-error/25 bg-error-soft text-error', mark: '!' },
  success: { box: 'border-success/25 bg-success-soft text-success', mark: '✓' },
  info: { box: 'border-info/25 bg-info-soft text-info', mark: 'i' },
}

export default function Alert({ tone = 'error', children, className = '' }) {
  const { box, mark } = TONES[tone]

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-sm rounded-lg border p-sm ${box} ${className}`}
    >
      <span
        aria-hidden="true"
        className="mt-[2px] flex h-5 w-5 shrink-0 items-center justify-center rounded-pill border border-current text-caption font-bold"
      >
        {mark}
      </span>
      <p className="text-label font-normal leading-5">{children}</p>
    </div>
  )
}
