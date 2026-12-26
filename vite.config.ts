import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// The app is served from https://<account>.github.io/potager/
const base = '/potager/';

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    VitePWA({
      // A new version installs, then waits: the app shows a banner and reloads only on click
      // (docs/journal.md, batch 1). No reload in the middle of an entry.
      registerType: 'prompt',
      injectRegister: false, // registered in src/app/registerServiceWorker.ts
      includeManifestIcons: false, // already covered by globPatterns below
      manifest: {
        id: base,
        name: 'Mon potager',
        short_name: 'Potager',
        description: 'Semis, repiquages, plan du terrain, rotations et récoltes.',
        lang: 'fr',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#FFFDF7',
        theme_color: '#2F5D3A',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Everything the app needs offline. Chrome and Edge only need the woff2 fonts.
        // .mjs: the pdf.js worker, to read a PDF capture offline.
        globPatterns: ['**/*.{html,js,mjs,css,svg,png,webp,woff2}'],
        // Optional parts of jsPDF, loaded only by doc.html() and SVG-as-image, which the app does
        // not use (the PDF export goes through svg2pdf.js): about 380 KB kept out of the offline cache.
        globIgnores: ['**/html2canvas-*.js', '**/purify.es-*.js', '**/index.es-*.js'],
        cleanupOutdatedCaches: true,
        // Take control on the first visit, so the app works offline right after it was opened once.
        // No skipWaiting: an update waits for the "Mettre à jour" click (src/app/UpdateBanner.tsx).
        clientsClaim: true,
      },
    }),
  ],
  build: {
    target: 'es2022',
    // Two pages: the app, and /installer/, the page to send to someone who installs it.
    rolldownOptions: { input: ['index.html', 'installer/index.html'] },
  },
});
