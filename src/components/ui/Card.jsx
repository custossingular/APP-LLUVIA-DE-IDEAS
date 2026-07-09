/** Card (§10.5): blanca, radio 16px, borde suave, sombra mínima. */
export default function Card({ as: Tag = 'div', selected = false, interactive = false, className = '', children, ...props }) {
  return (
    <Tag
      className={[
        'rounded-xl border bg-white p-md tablet:p-lg',
        selected ? 'border-brand bg-brand-a08' : 'border-edge',
        interactive
          ? 'text-left shadow-soft transition-all duration-200 hover:border-brand/40 hover:shadow-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'
          : '',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </Tag>
  )
}
