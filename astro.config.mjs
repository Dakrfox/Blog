// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // TODO §14: definir dominio. Afecta canonical, hreflang y (fase 5) RSS.
  site: 'https://example.com',

  trailingSlash: 'always',

  // §4.3 / D-08: prefijo de idioma explícito en TODAS las rutas.
  // redirectToDefaultLocale queda en false porque la raíz se resuelve
  // con la entrada de `redirects` de abajo (dev) y public/_redirects (prod).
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
    // §7.3: `style-src 'self'` prohíbe <style> inline. Astro inlinea hojas
    // pequeñas por defecto; desactivarlo no es cosmético, es lo que hace
    // viable la CSP estricta.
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
      // §7.5: nada de source maps en el output.
      sourcemap: false,
      // Evita que Vite inline assets como data: URIs, que romperían
      // img-src 'self' / font-src 'self'.
      assetsInlineLimit: 0,
    },
  },
});
