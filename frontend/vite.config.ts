import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api/restaurants': {
        target: 'http://localhost:5003',
        changeOrigin: true,
      },
      '/api/menu-items': {
        target: 'http://localhost:5003',
        changeOrigin: true,
      },
      '/api/cart': {
        target: 'http://localhost:5003',
        changeOrigin: true,
      },
      '/api/address': {
        target: 'http://localhost:5003',
        changeOrigin: true,
      },
      '/api/orders': {
        target: 'http://localhost:5003',
        changeOrigin: true,
      },
      '/api/rider': {
        target: 'http://localhost:5004',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
});
