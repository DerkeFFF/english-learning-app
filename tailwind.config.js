/** @type {import('tailwindcss').Config} */
// Цвета-токены читаются из CSS-переменных (см. src/index.css): класс `dark` на <html> переключает палитру.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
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
        lime: token('lime'),
        violet: token('violet'),
        coral: token('coral'),
        sky: token('sky'),
        mint: token('mint'),
        sun: token('sun'),
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Unbounded', 'Manrope', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 40px -18px rgba(0, 0, 0, 0.22)',
        card: '0 1px 0 0 rgba(255,255,255,0.03), 0 18px 45px -28px rgba(0,0,0,0.28)',
        lift: '0 24px 60px -24px rgba(0, 0, 0, 0.35)',
        lime: '0 12px 30px -12px rgb(var(--lime) / 0.65)',
        accent: '0 0 0 1px rgb(var(--lime) / 0.55), 0 14px 34px -16px rgb(var(--lime) / 0.55)',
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
