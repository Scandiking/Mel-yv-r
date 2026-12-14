import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { getTides } from './api/_tides.ts';

// Dev-only stand-in for the Vercel Function at api/tides.ts
function tidalDevProxy(): Plugin {
  return {
    name: 'tidal-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api/tides', async (req, res) => {
        const url = new URL(req.url ?? '', 'http://localhost');
        const { status, body } = await getTides(url.searchParams.get('harbor'));
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(body));
      });
    },
  };
}

export default defineConfig({
  plugins: [
    tidalDevProxy(),
    react(),
    viteStaticCopy({
      targets: [
        {
          src: 'node_modules/@yr/weather-symbols/dist/svg/*.svg',
          dest: 'weather-icons',
        },
      ],
    }),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered manually in main.tsx so the Android app can skip it
      injectRegister: null,
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'Meloyvaer',
        short_name: 'Vær',
        description: 'Local weather and tidal forecast',
        theme_color: '#0a1628',
        background_color: '#0a1628',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        // No runtime caching of forecasts: useCachedForecast handles offline data
        // and needs to know when a response is really fresh.
      },
    }),
  ],
});
