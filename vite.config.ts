import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Убирает из preflight Tailwind дефолтные серые/синие цвета (рамки, плейсхолдеры, ring),
 * чтобы в собранном CSS оставалась только палитра Dark Glassmorphism.
 */
function paletteGuard(): Plugin {
  return {
    name: 'palette-guard',
    enforce: 'post',
    generateBundle(_options, bundle) {
      for (const item of Object.values(bundle)) {
        if (item.type !== 'asset' || !item.fileName.endsWith('.css') || typeof item.source !== 'string') continue;
        item.source = item.source
          .replace(/rgb\(\s*59\s+130\s+246\s*\/\s*\.5\s*\)/g, 'rgb(var(--accent) / 0.5)')
          .replace(/#9ca3af\b/gi, '#71717a')
          .replace(/#e5e7eb\b/gi, 'rgb(255 255 255 / 0.14)');
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), paletteGuard()],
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
