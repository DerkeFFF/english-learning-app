/** @type {import('tailwindcss').Config} */
// Единая палитра Deep Dark: значения читаются из CSS-переменных (см. src/index.css).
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
        line: token('line'),
        accent: token('accent'),
        silver: token('silver'),
        ember: token('ember'),
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Unbounded', 'Manrope', 'system-ui', 'sans-serif'],
      },
      /* Тени без больших размытий: дешёвые в отрисовке и не создают лишних слоёв. */
      boxShadow: {
        soft: '0 2px 6px rgb(var(--shadow) / var(--shadow-soft))',
        card: 'inset 0 1px 0 0 rgb(var(--ink) / 0.12)',
        lift: '0 10px 24px -10px rgb(var(--shadow) / var(--shadow-lift))',
        accent: '0 0 0 1px rgb(var(--accent) / 0.4)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.75rem',
      },
    },
  },
  plugins: [],
};
