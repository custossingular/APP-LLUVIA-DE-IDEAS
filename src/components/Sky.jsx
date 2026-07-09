import { useReducedMotion } from 'framer-motion'

/**
 * Fondo de nubes casi imperceptible: brand.primaryAlpha07 sobre blanco.
 * Es atmósfera, no decoración; por eso vive detrás de todo y no compite con nada.
 */
const CLOUDS = [
  { top: '6%', left: '-6%', width: 240, delay: '0s', duration: '11s' },
  { top: '22%', right: '-8%', width: 300, delay: '1.4s', duration: '13s' },
  { top: '58%', left: '4%', width: 180, delay: '0.7s', duration: '10s' },
  { top: '74%', right: '6%', width: 220, delay: '2.1s', duration: '12s' },
]

export default function Sky() {
  const reduce = useReducedMotion()

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-white">
      {CLOUDS.map((cloud, index) => {
        const { width, delay, duration, ...position } = cloud
        return (
          <div
            key={index}
            className="absolute"
            style={{
              ...position,
              width,
              animation: reduce ? undefined : `drift ${duration} ease-in-out ${delay} infinite`,
            }}
          >
            <CloudShape />
          </div>
        )
      })}
    </div>
  )
}

function CloudShape({ className = '' }) {
  return (
    <svg viewBox="0 0 200 110" className={`h-auto w-full ${className}`} fill="var(--brand-primary-alpha-07)">
      <path d="M52 100h100a30 30 0 0 0 4-59.7A44 44 0 0 0 72.5 27 28 28 0 0 0 52 100Z" />
    </svg>
  )
}

export { CloudShape }
