/** Estado vacío útil y humano (§10.9). Nunca parece un error técnico. */
export default function EmptyState({ icon, title, description, action = null }) {
  return (
    <div className="flex flex-col items-center gap-md px-md py-3xl text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-pill bg-brand-a08 text-brand">{icon}</div>

      <div className="flex max-w-[420px] flex-col gap-xs">
        <h2 className="text-cardTitle font-semibold text-ink-strong">{title}</h2>
        <p className="text-body text-ink">{description}</p>
      </div>

      {action}
    </div>
  )
}
