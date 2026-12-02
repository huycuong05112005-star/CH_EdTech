/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9ebff',
          200: '#bcdbff',
          300: '#8ec4ff',
          400: '#59a2ff',
          500: '#307eff',
          600: '#1b5ff6',
          700: '#1348e3',
          800: '#163bb7',
          900: '#173690',
          950: '#122257',
        },
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        // Centralized Design System Surface & Mathematical Tokens
        surface: {
          canvas: 'var(--color-surface-canvas)',
          subtle: 'var(--color-surface-subtle)',
          card: 'var(--color-surface-card)',
          overlay: 'var(--color-surface-overlay)',
          border: 'var(--color-surface-border)',
        },
        math: {
          point: '#0284c7',
          segment: '#2563eb',
          circle: '#d97706',
          polygon: '#059669',
          auxiliary: '#64748b',
          highlight: '#3b82f6',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        'display': ['2.25rem', { lineHeight: '2.75rem', letterSpacing: '-0.02em', fontWeight: '700' }], // 36px
        'h1': ['1.875rem', { lineHeight: '2.25rem', letterSpacing: '-0.02em', fontWeight: '700' }], // 30px
        'h2': ['1.375rem', { lineHeight: '1.75rem', letterSpacing: '-0.01em', fontWeight: '600' }], // 22px
        'h3': ['1.125rem', { lineHeight: '1.5rem', letterSpacing: '-0.01em', fontWeight: '600' }], // 18px
        'body-lg': ['1rem', { lineHeight: '1.5rem', fontWeight: '400' }], // 16px
        'body': ['0.875rem', { lineHeight: '1.25rem', fontWeight: '400' }], // 14px
        'label': ['0.8125rem', { lineHeight: '1.125rem', fontWeight: '500' }], // 13px
        'caption': ['0.75rem', { lineHeight: '1rem', fontWeight: '400' }], // 12px
      },
      spacing: {
        '4.5': '1.125rem', // 18px
        '13': '3.25rem',
      },
      borderRadius: {
        'sm': '4px',
        'DEFAULT': '6px',
        'md': '8px',
        'lg': '10px',
        'xl': '12px',
        '2xl': '16px',
      }
    },
  },
  plugins: [],
}
