import { motion, useReducedMotion } from 'framer-motion'
import { MicIcon, StarIcon } from './ui/icons.jsx'
import { relativeDate, seedFrom } from '../lib/format.js'

/**
 * Vista «Nube» del panel: cada idea es una nube que flota en el cielo de Bonho.
 * El movimiento es lento y de amplitud corta; se puede leer sin marearse.
 */
export default function IdeaCloud({ ideas, onSelect }) {
  const reduce = useReducedMotion()

  return (
    <ul className="flex flex-wrap items-center justify-center gap-md py-lg">
      {ideas.map((idea) => {
        const seed = seedFrom(idea.id)
        const delay = (seed % 40) / 10
        const duration = 8 + (seed % 5)
        const scale = [1, 1.06, 0.95][seed % 3]

        return (
          <motion.li
            key={idea.id}
            style={{ scale }}
            animate={reduce ? {} : { y: [0, -7, 0] }}
            transition={{ duration, delay, repeat: Infinity, ease: 'easeInOut' }}
          >
            <button
              type="button"
              onClick={() => onSelect(idea)}
              className={[
                'group flex max-w-[260px] flex-col items-start gap-xxs rounded-pill px-lg py-sm text-left',
                'border transition-colors duration-200',
                'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                idea.status === 'destacada'
                  ? 'border-brand bg-brand-a12 hover:bg-brand-a12'
                  : 'border-edge bg-white shadow-soft hover:border-brand/40',
              ].join(' ')}
            >
              <span className="flex w-full items-center gap-xs">
                {idea.status === 'destacada' && <StarIcon size={14} filled className="shrink-0 text-brand" />}
                {idea.audioUrl && <MicIcon size={14} className="shrink-0 text-brand" />}
                <span className="truncate text-label font-semibold text-ink-strong">{idea.title}</span>
              </span>

              <span className="text-caption text-ink-muted">
                {idea.authorName ?? 'Anónimo'} · {relativeDate(idea.createdAt)}
              </span>
            </button>
          </motion.li>
        )
      })}
    </ul>
  )
}
