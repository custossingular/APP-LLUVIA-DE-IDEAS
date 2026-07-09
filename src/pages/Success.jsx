import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import Button from '../components/ui/Button.jsx'
import Sky, { CloudShape } from '../components/Sky.jsx'
import { Wordmark } from '../components/ui/Header.jsx'
import { CheckIcon } from '../components/ui/icons.jsx'
import { motion as motionTokens } from '../theme/tokens.js'

/** Pantalla de éxito (§19.5): mensaje humano, confirmación discreta, próximo paso. */
export default function Success() {
  const navigate = useNavigate()
  const reduce = useReducedMotion()

  return (
    <>
      <Sky />

      <main className="mx-auto flex min-h-dvh max-w-form flex-col justify-between px-md py-xl">
        <div className="flex flex-1 flex-col items-center justify-center gap-xl text-center">
          <div className="relative flex w-full max-w-[280px] items-end justify-center" aria-hidden="true">
            <CloudShape className="w-[45%] translate-y-[14%] opacity-70" />
            <CloudShape className="w-[62%] -translate-x-[12%]" />
            <CloudShape className="w-[40%] -translate-x-[26%] translate-y-[8%] opacity-70" />

            <motion.span
              className="absolute inset-0 flex items-center justify-center"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15, duration: motionTokens.base, ease: motionTokens.ease }}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-brand text-white">
                <CheckIcon size={24} />
              </span>
            </motion.span>
          </div>

          <div className="flex flex-col gap-sm" role="status">
            <h1 className="text-display font-semibold text-ink-strong">Tu idea ya está en la nube</h1>
            <p className="max-w-[420px] text-body text-ink">
              Gracias por compartirla. El equipo la leerá y, si encaja, la verás tomar forma.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-sm pt-xl">
          <Button fullWidth onClick={() => navigate('/nueva', { replace: true })} className="max-w-[360px]">
            Compartir otra idea
          </Button>

          <Button variant="ghost" fullWidth onClick={() => navigate('/', { replace: true })} className="max-w-[360px]">
            Volver al inicio
          </Button>

          <div className="pt-md">
            <Wordmark />
          </div>
        </div>
      </main>
    </>
  )
}
