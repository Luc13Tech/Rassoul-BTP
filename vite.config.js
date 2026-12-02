import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // En local, /api est relayé vers l'API Render (comme sur Vercel)
    proxy: {
      '/api': { target: process.env.VITE_DEV_API || 'https://backend-rassoul-btp.onrender.com', changeOrigin: true, secure: true },
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          pdf: ['pdf-lib'],
        },
      },
    },
  },
});
