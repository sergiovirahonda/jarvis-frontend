/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        'jarvis-bg-base': '#08080E',
        'jarvis-bg-surface': '#0E0E1A',
        'jarvis-bg-elevated': '#16162A',
        'jarvis-bg-border': '#1E1E35',
        'jarvis-accent': '#7C5CFC',
        'jarvis-accent-dim': '#4A3899',
        'jarvis-green': '#00FF88',
        'jarvis-amber': '#FFB800',
        'jarvis-red': '#FF3B30',
        'jarvis-text': '#E8E8F0',
        'jarvis-text-dim': '#6B6B8A'
      },
      fontFamily: {
        sans: ['Geist', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      }
    }
  },
  plugins: [require('@tailwindcss/typography')]
}
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        jarvis: {
          bg: '#0a0c10',
          surface: '#0f1218',
          'surface-2': '#151a22',
          border: 'rgba(255,255,255,0.07)',
          blue: '#378ADD',
          'blue-dim': 'rgba(55,138,221,0.15)',
          green: '#1D9E75',
          'green-dim': 'rgba(29,158,117,0.12)',
          text: 'rgba(255,255,255,0.82)',
          'text-muted': 'rgba(255,255,255,0.35)',
          'text-hint': 'rgba(255,255,255,0.18)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      transitionDuration: {
        150: '150ms',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
}
