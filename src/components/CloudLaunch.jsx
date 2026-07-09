import { motion, useReducedMotion } from 'framer-motion'
import { CloudShape } from './Sky.jsx'
import { motion as motionTokens } from '../theme/tokens.js'

/**
 * El momento de la app: la idea escrita se convierte en una nube y sube hasta
 * el cúmulo, que la acoge con un latido suave.
 *
 * Es movimiento funcional (§14.1): confirma la acción y explica la metáfora del
 * producto. Sin rebotes, sin brillos, sin ruido.
 */
export const LAUNCH_MS = 2000
export const LAUNCH_MS_REDUCED = 500

export default function CloudLaunch({ title }) {
  const reduce = useReducedMotion()

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-white px-md"
    >
      {/* El cúmulo: la nube de ideas donde vive todo lo que envía el equipo. */}
      <motion.div
        className="pointer-events-none absolute top-[14%] flex w-full max-w-[420px] items-end justify-center"
        animate={reduce ? {} : { scale: [1, 1, 1.05, 1] }}
        transition={{ duration: LAUNCH_MS / 1000, times: [0, 0.7, 0.85, 1], ease: 'easeOut' }}
      >
        <CloudShape className="w-[45%] translate-y-[14%] opacity-70" />
        <CloudShape className="w-[62%] -translate-x-[12%]" />
        <CloudShape className="w-[40%] -translate-x-[26%] translate-y-[8%] opacity-70" />
      </motion.div>

      {/* La idea, ya hecha nube, ascendiendo. */}
      <motion.div
        className="relative z-10 w-full max-w-[300px]"
        initial={reduce ? { opacity: 0 } : { y: 120, opacity: 0, scale: 0.94 }}
        animate={
          reduce
            ? { opacity: 1 }
            : { y: [120, 0, -180], opacity: [0, 1, 0], scale: [0.94, 1, 0.62] }
        }
        transition={{
          duration: reduce ? LAUNCH_MS_REDUCED / 1000 : LAUNCH_MS / 1000,
          times: reduce ? undefined : [0, 0.32, 1],
          ease: motionTokens.ease,
        }}
      >
        <div className="rounded-xl border border-edge bg-white p-md text-center shadow-soft">
          <p className="line-clamp-2 text-label font-semibold text-ink-strong">{title}</p>
        </div>
      </motion.div>

      <motion.p
        className="absolute bottom-[18%] text-center text-body italic text-ink-muted"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: motionTokens.base }}
      >
        Tu idea está subiendo a la nube…
      </motion.p>
    </div>
  )
}
