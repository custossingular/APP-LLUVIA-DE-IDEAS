import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { IconButton } from './Button.jsx'
import { CloseIcon } from './icons.jsx'
import { motion as motionTokens } from '../../theme/tokens.js'

/** Modal (§10.8): blanco, radio 16px, sombra suave, overlay discreto. */
export default function Modal({ open, onClose, title, children, footer = null }) {
  const panelRef = useRef(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center tablet:items-center">
          <motion.div
            className="absolute inset-0 bg-ink-strong/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: motionTokens.fast }}
            onClick={onClose}
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative flex max-h-[88vh] w-full max-w-[560px] flex-col rounded-t-xl bg-white shadow-modal outline-none tablet:rounded-xl"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: motionTokens.base, ease: motionTokens.ease }}
          >
            <div className="flex items-start justify-between gap-md border-b border-hairline p-md">
              <h2 className="pt-xs text-cardTitle font-semibold text-ink-strong">{title}</h2>
              <IconButton label="Cerrar" onClick={onClose}>
                <CloseIcon />
              </IconButton>
            </div>

            <div className="flex-1 overflow-y-auto p-md tablet:p-lg">{children}</div>

            {footer && <div className="border-t border-hairline p-md">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
