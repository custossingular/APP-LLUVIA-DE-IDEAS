/**
 * Tokens en JavaScript (§18.1), para lo que no puede resolverse con clases:
 * animaciones, SVG generados y cualquier consumidor programático.
 */
export const colors = {
  brand: {
    primary: '#AD998F',
    primaryAlpha12: 'rgba(173, 153, 143, 0.12)',
    primaryAlpha08: 'rgba(173, 153, 143, 0.08)',
    primaryAlpha07: 'rgba(173, 153, 143, 0.07)',
  },
  neutral: { white: '#FFFFFF', canvas: '#F9FAFB' },
  text: { strong: '#171717', default: '#525252', medium: '#404040', muted: '#828282' },
  line: { soft: '#EBEBEB' },
  border: { soft: 'rgba(51, 51, 51, 0.08)' },
  divider: { strong: 'rgba(5, 26, 46, 0.10)' },
  semantic: { error: '#9F3A32', success: '#3F6E52', warning: '#8A6A2F', info: '#3F5D75' },
}

export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, '2xl': 40, '3xl': 60 }

export const radius = { sm: 8, md: 10, lg: 12, xl: 16, pill: 9999 }

export const breakpoints = { mobile: 0, tablet: 480, laptop: 992, desktop: 1440, bigScreen: 1920 }

/** Movimiento funcional, suave y discreto (§14). Nada de rebotes. */
export const motion = {
  fast: 0.18,
  base: 0.28,
  slow: 0.48,
  ease: [0.22, 0.61, 0.36, 1],
}
