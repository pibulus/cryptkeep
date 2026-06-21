import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    sveltekit(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: false,
      workbox: {
        globPatterns: [
          "**/*.{js,css,svg,png,ico,webmanifest,xml}",
          "_app/**/*.{js,css,svg,png}",
        ],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/qrbuddy\.app\/.*/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "qr-cache",
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    port: 3005,
    host: true,
    strictPort: true,
  },
  esbuild: {
    drop: process.env.NODE_ENV === "production" ? ["console", "debugger"] : [],
  },
  build: {
    assetsInlineLimit: (file) =>
      /mascot\/art\/.*\.svg$/.test(file) ? false : undefined,
  },
});
