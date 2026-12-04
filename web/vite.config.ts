import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const API = 'http://localhost:3333';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    host: true, // permite abrir pelo celular na mesma rede (http://IP-DO-COMPUTADOR:5173)
    port: 5173,
    // changeOrigin: false mantem o Host original (necessario para a protecao de origem da API)
    proxy: {
      '/api': { target: API, changeOrigin: false },
      '/uploads': { target: API, changeOrigin: false },
    },
  },
  build: { outDir: 'dist', chunkSizeWarningLimit: 900 },
});
