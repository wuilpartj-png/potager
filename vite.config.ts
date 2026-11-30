import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json' with { type: 'json' };

// The app is served from https://<account>.github.io/potager/
export default defineConfig({
  base: '/potager/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [react()],
  build: {
    target: 'es2022',
  },
});
