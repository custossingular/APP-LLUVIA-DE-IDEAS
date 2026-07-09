/**
 * Tokens del Manual de Marca de Bonho.
 * Ningún valor visual se escribe fuera de este fichero (§17.1: tokens antes que pantallas).
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    // Breakpoints oficiales (§9.4). Sustituyen a los de Tailwind: no existe sm/md/lg.
    screens: {
      tablet: '480px',
      laptop: '992px',
      desktop: '1440px',
      bigScreen: '1920px',
    },
    extend: {
      colors: {
        brand: {
          DEFAULT: '#AD998F',
          a12: 'rgba(173, 153, 143, 0.12)',
          a08: 'rgba(173, 153, 143, 0.08)',
          a07: 'rgba(173, 153, 143, 0.07)',
        },
        canvas: '#F9FAFB',
        ink: {
          DEFAULT: '#525252',
          strong: '#171717',
          medium: '#404040',
          muted: '#828282',
        },
        hairline: '#EBEBEB',
        edge: 'rgba(51, 51, 51, 0.08)',
        divider: 'rgba(5, 26, 46, 0.10)',
        // Semánticos (§5.4): sobrios, cálidos y con contraste AA sobre blanco.
        success: { DEFAULT: '#3F6E52', soft: 'rgba(63, 110, 82, 0.10)' },
        error: { DEFAULT: '#9F3A32', soft: 'rgba(159, 58, 50, 0.10)' },
        warning: { DEFAULT: '#8A6A2F', soft: 'rgba(138, 106, 47, 0.10)' },
        info: { DEFAULT: '#3F5D75', soft: 'rgba(63, 93, 117, 0.10)' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      // Jerarquía tipográfica oficial (§6.3).
      fontSize: {
        caption: ['12px', { lineHeight: '18px' }],
        captionLg: ['13px', { lineHeight: '20px' }],
        label: ['14px', { lineHeight: '20px' }],
        button: ['15px', { lineHeight: '20px' }],
        body: ['16px', { lineHeight: '26px' }],
        bodyDesktop: ['14px', { lineHeight: '22px' }],
        cardTitle: ['18px', { lineHeight: '26px' }],
        cardTitleLg: ['21px', { lineHeight: '30px' }],
        sectionTitle: ['21px', { lineHeight: '30px' }],
        sectionTitleLg: ['24px', { lineHeight: '34px' }],
        display: ['24px', { lineHeight: '34px' }],
      },
      // Escala de espaciado oficial (§7.1).
      spacing: {
        xxs: '4px',
        xs: '8px',
        sm: '12px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        '2xl': '40px',
        '3xl': '60px',
      },
      // Radios oficiales (§8.1).
      borderRadius: {
        sm: '8px',
        md: '10px',
        lg: '12px',
        xl: '16px',
        pill: '9999px',
      },
      // Sombras mínimas y difusas (§8.3).
      boxShadow: {
        soft: '0 1px 2px rgba(23, 23, 23, 0.03), 0 6px 20px rgba(23, 23, 23, 0.04)',
        modal: '0 8px 40px rgba(23, 23, 23, 0.10)',
      },
      maxWidth: {
        content: '900px',
        form: '768px',
      },
      keyframes: {
        drift: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        drift: 'drift 9s ease-in-out infinite',
        fadeUp: 'fadeUp 320ms ease-out both',
      },
    },
  },
  plugins: [],
}
