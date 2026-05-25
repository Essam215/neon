// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/renderer/**/*.{js,jsx,ts,tsx}',
    './src/renderer/index.html'
  ],
  theme: {
    extend: {
      colors: {
        // NEON brand palette — neon cyan/blue identity
        neon: {
          cyan:    '#00f5ff',
          blue:    '#0080ff',
          purple:  '#7b2fff',
          dark:    '#050810',
          surface: '#0d1117',
          card:    '#111827',
          border:  '#1f2937',
          muted:   '#374151',
          text:    '#e2e8f0',
          dim:     '#6b7280'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow':  'spin 8s linear infinite'
      }
    }
  },
  plugins: []
}