const dateFormatter = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' })
const timeFormatter = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

/** «Hace un momento», «Hace 3 horas», «12 de marzo». Sin librerías. */
export function relativeDate(isoString) {
  const date = new Date(isoString)
  const minutes = Math.round((Date.now() - date.getTime()) / 60000)

  if (minutes < 2) return 'Hace un momento'
  if (minutes < 60) return `Hace ${minutes} minutos`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `Hace ${hours} ${hours === 1 ? 'hora' : 'horas'}`
  if (hours < 48) return 'Ayer'

  return dateFormatter.format(date)
}

export function fullDate(isoString) {
  const date = new Date(isoString)
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date)}`
}

export function duration(seconds) {
  if (!seconds && seconds !== 0) return ''
  const minutes = Math.floor(seconds / 60)
  const rest = Math.floor(seconds % 60)
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

/** Reparto estable a partir del id: la misma idea flota siempre igual. */
export function seedFrom(id) {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  return hash
}
