/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter Variable', 'Noto Sans SC', 'system-ui', 'sans-serif'],
        serif: ['Source Serif 4', 'Noto Serif SC', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace']
      },
      colors: {
        ink: '#111827',
        muted: '#6B7280',
        paper: '#F3F4F6'
      },
      boxShadow: {
        paper: '0 1px 2px rgba(16,24,40,.04), 0 18px 48px -20px rgba(16,24,40,.28)'
      }
    }
  },
  plugins: []
}
