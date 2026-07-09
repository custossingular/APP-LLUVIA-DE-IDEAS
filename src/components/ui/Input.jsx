/** Input y textarea (§10.4): blancos, borde taupe, radio 8px, altura táctil cómoda. */
const SHARED =
  'w-full rounded-sm border bg-white px-sm text-body text-ink-strong transition-colors duration-200 ' +
  'placeholder:text-ink-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ' +
  'disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-muted'

const borderFor = (hasError) => (hasError ? 'border-error' : 'border-brand')

export default function Input({ hasError = false, className = '', ...props }) {
  return <input className={`${SHARED} h-11 ${borderFor(hasError)} ${className}`} {...props} />
}

export function Textarea({ hasError = false, rows = 5, className = '', ...props }) {
  return <textarea rows={rows} className={`${SHARED} resize-y py-sm ${borderFor(hasError)} ${className}`} {...props} />
}
