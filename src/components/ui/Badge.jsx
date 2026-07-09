/** Badges y chips (§10.6). Etiquetas cortas, nunca párrafos. */
const TONES = {
  soft: 'bg-brand-a12 text-ink-medium',
  strong: 'bg-brand text-white',
  neutral: 'bg-canvas text-ink-muted border border-hairline',
  success: 'bg-success-soft text-success',
  info: 'bg-info-soft text-info',
}

export default function Badge({ tone = 'soft', icon = null, children, className = '' }) {
  return (
    <span
      className={[
        'inline-flex items-center gap-xxs rounded-pill px-sm py-xxs',
        'text-caption font-semibold whitespace-nowrap',
        TONES[tone],
        className,
      ].join(' ')}
    >
      {icon}
      {children}
    </span>
  )
}

/** Chip de filtro. El estado activo no depende solo del color (§16.1): cambia borde y peso. */
export function FilterChip({ active = false, children, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={[
        'inline-flex h-9 items-center rounded-pill border px-md text-label transition-colors duration-200',
        active
          ? 'border-brand bg-brand-a12 font-semibold text-ink-strong'
          : 'border-hairline bg-white font-normal text-ink hover:border-brand/40 hover:bg-brand-a07',
      ].join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
