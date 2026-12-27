// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// El sitemap se genera con las páginas ya escritas en dist, así que basta con
// leer cada una para dejar fuera las que llevan noindex.
const isIndexable = (/** @type {string} */ page) => {
  const file = new URL(`./dist${new URL(page).pathname}index.html`, import.meta.url);
  return !readFileSync(file, 'utf8').includes('<meta name="robots" content="noindex');
};

export default defineConfig({
  site: 'https://blog-5vh.pages.dev',

  integrations: [sitemap({ filter: isIndexable })],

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
