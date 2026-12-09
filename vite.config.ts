import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// GitHub Pages serves the site under /<repo>/, locally we use the root.
const base = process.env.GITHUB_ACTIONS ? '/lastbastion/' : '/';

export default defineConfig({
  base,
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      // Icons (PWA sizes, maskable, apple-touch-icon, favicon) are generated from this SVG at build time.
      pwaAssets: {
        image: 'public/icon.svg',
        preset: 'minimal-2023',
        overrideManifestIcons: true,
        includeHtmlHeadLinks: true,
      },
      manifest: {
        name: 'Last Bastion',
        short_name: 'Last Bastion',
        description: 'Tower Defense durch die Zeitalter – von der Steinzeit bis in die Zukunft.',
        lang: 'de',
        start_url: base,
        scope: base,
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'landscape',
        background_color: '#14110f',
        theme_color: '#14110f',
        categories: ['games'],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,json,woff2,mp3,ogg}'],
        // Phaser alone is well above the 2 MiB default.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // Era atlases are not precached: each loads when its era is reached and is kept from then on.
        globIgnores: ['**/sprites/**'],
        runtimeCaching: [
          {
            urlPattern: /\/sprites\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'sprites', expiration: { maxEntries: 40 } },
          },
          {
            // 3D bastion per era (src/ui/bastion3d.ts), kept once loaded.
            urlPattern: /\/models\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'models', expiration: { maxEntries: 20 } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
