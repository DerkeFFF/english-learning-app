/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#15161C',
          800: '#1D1F28',
          700: '#282B37',
          600: '#3A3E4D',
        },
        paper: '#F5F2EB',
        cream: '#FCFAF6',
        lime: '#C9F26B',
        violet: '#6C5CE7',
        coral: '#FF7A59',
        sky: '#3B9EFF',
        mint: '#2BC48A',
        sun: '#FFC857',
        muted: '#74716A',
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Unbounded', 'Manrope', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 40px -18px rgba(21, 22, 28, 0.22)',
        card: '0 1px 0 0 rgba(21,22,28,0.04), 0 18px 45px -28px rgba(21,22,28,0.28)',
        lift: '0 24px 60px -24px rgba(21, 22, 28, 0.35)',
        lime: '0 12px 30px -12px rgba(160, 214, 54, 0.65)',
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
