/** @type {import('tailwindcss').Config} */
// Единая палитра Dark Glassmorphism: значения читаются из CSS-переменных (см. src/index.css).
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: token('ink'),
        night: {
          DEFAULT: token('night'),
          800: token('night-800'),
        },
        paper: token('paper'),
        cream: token('cream'),
        surface: token('surface'),
        accent: token('accent'),
        silver: token('silver'),
        ember: token('ember'),
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Unbounded', 'Manrope', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 32px rgba(0, 0, 0, 0.45)',
        card: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.15), 0 8px 32px rgba(0, 0, 0, 0.6)',
        lift: '0 24px 60px -24px rgba(0, 0, 0, 0.7)',
        accent: '0 0 0 1px rgb(var(--accent) / 0.45), 0 14px 34px -16px rgb(var(--accent) / 0.4)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.75rem',
      },
      keyframes: {
        'pulse-soft': {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.06)', opacity: '0.85' },
        },
        'spin-slow': {
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        'spin-slow': 'spin-slow 14s linear infinite',
      },
    },
  },
  plugins: [],
};
