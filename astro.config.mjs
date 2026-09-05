// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://blog-5vh.pages.dev',

  integrations: [sitemap()],

  trailingSlash: 'always',

  i18n: {
    locales: ['en', 'es'],
    defaultLocale: 'en',
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false,
    },
  },

  redirects: {
    '/': '/en/',
  },

  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },

  markdown: {
    shikiConfig: {
      theme: 'github-light',
      wrap: false,
    },
  },

  vite: {
    plugins: [tailwindcss()],
    build: {
      sourcemap: false,
      assetsInlineLimit: 0,
    },
  },
});
