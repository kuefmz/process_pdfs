import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { SITE_URL, BASE_PATH } from './site.config.mjs'
import { topics } from './scripts/seo-topics.mjs'

export default defineConfig({
  base: BASE_PATH,
  plugins: [
    react(),
    {
      name: 'site-url',
      transformIndexHtml: {
        order: 'pre',
        handler: html => html.replaceAll('%SITE_URL%', SITE_URL),
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        privacy: resolve('privacy/index.html'),
        ...Object.fromEntries(topics.map(({slug}) => [slug, resolve(slug, 'index.html')])),
      },
    },
  },
})
