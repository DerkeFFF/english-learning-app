import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' — все ассеты подключаются относительно, поэтому сборка работает
// и в корне домена, и в подпапке GitHub Pages (/english-learning-app/).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
