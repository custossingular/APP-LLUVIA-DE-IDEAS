/**
 * Paso 2 del formulario: cómo prefiere contarlo el empleado.
 *
 * Nota de marca: el emoji rompe el sistema de iconos lineales del §12, pero es
 * lo que pidió el cliente explícitamente para esta pantalla. Está aislado aquí
 * y marcado como decorativo para los lectores de pantalla.
 */
const OPTIONS = [
  { value: 'escribir', emoji: '✍️', title: 'Escribir', description: 'Responde unas preguntas rápidas' },
  { value: 'grabar', emoji: '🎤', title: 'Mandar audio', description: 'Cuéntalo hablando, sin escribir' },
]

export default function ModeChoice({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="¿Cómo quieres contarlo?" className="grid grid-cols-2 gap-sm tablet:gap-md">
      {OPTIONS.map((option) => {
        const selected = value === option.value

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={[
              'flex flex-col items-center gap-xs rounded-xl border px-sm py-lg text-center',
              'transition-colors duration-200',
              'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
              selected ? 'border-brand bg-brand-a08' : 'border-edge bg-white hover:border-brand/40 hover:bg-brand-a07',
            ].join(' ')}
          >
            <span aria-hidden="true" className="text-[34px] leading-none">
              {option.emoji}
            </span>

            <span className="text-cardTitle font-semibold text-ink-strong">{option.title}</span>
            <span className="max-w-[160px] text-label text-ink-muted">{option.description}</span>
          </button>
        )
      })}
    </div>
  )
}
