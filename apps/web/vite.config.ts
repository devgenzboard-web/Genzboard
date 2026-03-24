import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: {
        enabled: false
      },
      manifest: {
        name: 'Genzboard',
        short_name: 'Genzboard',
        description: 'Storyboard PWA for Animators',
        theme_color: '#0d0d0f',
        background_color: '#0d0d0f',
        display: 'standalone',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      }
    })
  ],
  resolve: {
    alias: { '@web': path.resolve(__dirname, './src') }
  },
  server: {
    port: 6173,
    open: true,
    strictPort: true,
  }
})
