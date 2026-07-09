import Spinner from './Spinner.jsx'

/** Botón principal y secundario (§10.2, §10.3). Estados: normal, hover, pressed, disabled, loading. */
const VARIANTS = {
  primary:
    'bg-brand text-white border border-brand hover:bg-[#9d8a80] active:bg-[#8f7e75] disabled:bg-brand/40 disabled:border-transparent',
  secondary:
    'bg-white text-brand border border-brand hover:bg-brand-a08 active:bg-brand-a12 disabled:text-brand/40 disabled:border-brand/30',
  ghost:
    'bg-transparent text-ink-medium border border-transparent hover:bg-brand-a07 active:bg-brand-a12 disabled:text-ink-muted',
  // Solo para acciones destructivas confirmadas. Nunca como acción primaria de pantalla.
  danger:
    'bg-error text-white border border-error hover:bg-[#8b322b] active:bg-[#7b2c26] disabled:bg-error/40 disabled:border-transparent',
}

export default function Button({
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon = null,
  children,
  className = '',
  ...props
}) {
  const isBlocked = disabled || loading

  return (
    <button
      type={type}
      disabled={isBlocked}
      aria-busy={loading || undefined}
      className={[
        'inline-flex h-[45px] items-center justify-center gap-xs rounded-sm px-lg',
        'text-button font-semibold transition-colors duration-200',
        'disabled:cursor-not-allowed',
        VARIANTS[variant],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {loading ? <Spinner size={18} /> : icon}
      <span>{children}</span>
    </button>
  )
}

/** Icon button circular con área táctil de 44px (§12.2, §16.1). */
export function IconButton({ label, children, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={[
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pill',
        'text-ink-medium transition-colors duration-200',
        'hover:bg-brand-a08 hover:text-brand active:bg-brand-a12',
        'disabled:cursor-not-allowed disabled:text-ink-muted disabled:hover:bg-transparent',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
