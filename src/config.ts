/* Constantes del sitio. Lo que cambia cuando cambian decisiones, no código. */

/** TODO §14: dominio y registrador sin definir. Cambiar aquí y en
 *  `site` de astro.config.mjs. */
export const SITE_NAME = 'Nicolás';

/** §7.6 / D-11: idealmente un alias dedicado vía Cloudflare Email Routing,
 *  no un correo personal directo. Provisional: sin dominio propio todavía
 *  (TODO §14), se usa este alias de Gmail hasta que exista el alias real. */
export const CONTACT_EMAIL = 'nivaner+connect@gmail.com';

/** Perfiles públicos. Sin teléfono, dirección, fecha de nacimiento ni foto
 *  (§7.6 / D-12). */
export const PROFILES: { label: string; url: string }[] = [
  { label: 'LinkedIn', url: 'https://www.linkedin.com/in/nimartine' },
  // { label: 'GitHub', url: 'https://github.com/...' },
];

/**
 * §12 — umbrales de publicación.
 *
 * Que el código exista y que la sección esté enlazada en la navegación son
 * cosas separadas. Un blog con una sola entrada que anuncia futuras entradas
 * resta credibilidad. La navegación consulta esto en cada build: las secciones
 * aparecen solas cuando el contenido llega al umbral, y no antes.
 */
export const NAV_THRESHOLDS = {
  /** Siempre visible. */
  about: 0,
  writeups: 3,
  projects: 2,
  blog: 1,
  /** Técnicas ATT&CK distintas etiquetadas para que la matriz informe. */
  coverage: 6,
} as const;

/** Cuántos write-ups lista el home. */
export const HOME_WRITEUP_COUNT = 2;

/** TODO §14: la estrategia de generación del PDF desde `cv.yaml` está sin
 *  definir, así que `public/cv.pdf` todavía no existe. Poner en true cuando
 *  `scripts/build-cv-pdf.mjs` lo produzca; hasta entonces el enlace de
 *  descarga no se pinta, para no ofrecer un 404. */
export const CV_PDF_AVAILABLE = false;
