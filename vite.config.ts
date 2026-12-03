import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // El SW nuevo se instala y toma el control solo, sin esperar a que se cierren las pestañas.
      registerType: 'autoUpdate',
      // El registro lo hace src/main.tsx con 'virtual:pwa-register' (no registrar /sw.js a mano).
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons.svg'],
      manifest: {
        id: '/',
        name: 'Árbol de Problemas',
        short_name: 'Árbol',
        description: 'Gestión territorial de casos - Red Nacional de Migrantes y Promigrantes',
        lang: 'es',
        theme_color: '#0f766e',
        background_color: '#f8fafc',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // Borra del caché los archivos de versiones anteriores (causa del "SW atascado").
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            // Supabase jamás se cachea: la sincronización siempre va directo a la red.
            urlPattern: ({ url }: { url: URL }) => url.hostname.endsWith('.supabase.co'),
            handler: 'NetworkOnly'
          }
        ]
      }
    })
  ],
})
