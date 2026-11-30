import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The app is served from https://<account>.github.io/potager/
export default defineConfig({
  base: '/potager/',
  plugins: [react()],
  build: {
    target: 'es2022',
  },
});
