import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gb: {
          bg:          '#0e0e10',
          surface:     '#141416',
          card:        '#1a1a1d',
          cardHover:   '#202025',
          chrome:      '#0c0c0e',
          border:      'rgba(255,255,255,0.07)',
          borderHover: 'rgba(255,255,255,0.14)',

          accent:      '#e8614a',
          accentLight: '#f07560',
          accentDim:   'rgba(232,97,74,0.15)',

          green:       '#4ade80',
          greenDim:    'rgba(74,222,128,0.15)',
          orange:      '#fb923c',
          orangeDim:   'rgba(251,146,60,0.15)',
          red:         '#f87171',
          redDim:      'rgba(248,113,113,0.15)',

          textPri:     '#f0f0f0',
          textSec:     '#888892',
          textDim:     '#444450',
          textMuted:   '#2a2a32',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Inter var', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']
      }
    }
  },
  plugins: []
} satisfies Config
