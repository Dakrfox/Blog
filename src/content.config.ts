import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

/* Modelo de contenido — §3 del documento de arquitectura.
 *
 * Cuatro naturalezas distintas, cuatro schemas. Mezclarlos produce campos
 * vacíos y schemas laxos.
 *
 * La validación es deliberadamente hostil: un write-up sin `attackTechniques`
 * rompe el build (§3.6). Es el mecanismo que impide que se cuele contenido
 * que degrade la matriz de cobertura. No relajar estos schemas para
 * desbloquear una publicación; corregir el contenido.
 */

const LANGS = ['en', 'es'] as const;
const PERSPECTIVE = ['offensive', 'defensive', 'both'] as const;

/** ID ATT&CK: T1059, T1059.001. La nomenclatura exacta importa porque es la
 *  clave de unión entre write-ups, proyectos y páginas de técnica (§3.5). */
const attackTechnique = z
  .string()
  .regex(/^T\d{4}(\.\d{3})?$/, 'ID ATT&CK inválido. Formato esperado: T1059 o T1059.001');

/**
 * Deriva `<lang>/<slug>` de `mi-slug/index.en.md`.
 *
 * El idioma vive en el nombre del archivo (§13.2), no en el frontmatter: dos
 * fuentes para el mismo dato se desincronizan. Si alguien declara `lang` en el
 * frontmatter y contradice el archivo, el build falla en vez de elegir uno.
 */
function idFromLocalizedEntry(collection: string) {
  return ({ entry, data }: { entry: string; data: Record<string, unknown> }) => {
    const match = entry.match(/^(.+)\/index\.(en|es)\.mdx?$/);
    if (!match) {
      throw new Error(
        `[${collection}] "${entry}" no sigue la convención carpeta/index.<lang>.md (§13.2).`,
      );
    }
    const [, slug, lang] = match;
    if (typeof data.lang === 'string' && data.lang !== lang) {
      throw new Error(
        `[${collection}] "${entry}" declara lang: "${data.lang}" pero el archivo dice "${lang}".`,
      );
    }
    return `${lang}/${slug}`;
  };
}

/** Campos comunes a todo lo que se publica en dos idiomas. */
const localized = {
  title: z.string(),
  /** Redundante con el sufijo del archivo. Opcional; si está, se valida. */
  lang: z.enum(LANGS).optional(),
  /** Enlaza el par de traducción. Por defecto el slug, que ya es compartido
   *  porque ambos idiomas viven en la misma carpeta. Solo se declara si dos
   *  entradas con slugs distintos deben enlazarse. */
  translationKey: z.string().optional(),
  summary: z.string().max(280),
};

const writeups = defineCollection({
  loader: glob({
    base: './src/content/writeups',
    pattern: '**/index.{en,es}.{md,mdx}',
    generateId: idFromLocalizedEntry('writeups'),
  }),
  schema: z.object({
    ...localized,
    date: z.coerce.date(),
    perspective: z.enum(PERSPECTIVE),
    platform: z.string(),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    tools: z.array(z.string()).default([]),
    // Sin esto el build falla, y es intencional (§3.6 / §13.4 paso 3).
    attackTechniques: z.array(attackTechnique).min(1),
    status: z.enum(['draft', 'published']).default('draft'),
  }),
});

const projects = defineCollection({
  loader: glob({
    base: './src/content/projects',
    pattern: '**/index.{en,es}.{md,mdx}',
    generateId: idFromLocalizedEntry('projects'),
  }),
  schema: z.object({
    ...localized,
    perspective: z.enum(PERSPECTIVE),
    status: z.enum(['activo', 'pausado', 'archivado']),
    stack: z.array(z.string()).default([]),
    repoUrl: z.url().nullable().default(null),
    startDate: z.coerce.date(),
    // §13.6: los proyectos son documentos vivos, no publicaciones fechadas.
    // El home ordena por esta fecha.
    lastUpdated: z.coerce.date(),
    relatedWriteups: z.array(z.string()).default([]),
    attackTechniques: z.array(attackTechnique).default([]),
    draft: z.boolean().default(false),
  }),
});

const posts = defineCollection({
  loader: glob({
    base: './src/content/posts',
    pattern: '**/index.{en,es}.{md,mdx}',
    generateId: idFromLocalizedEntry('posts'),
  }),
  schema: z.object({
    ...localized,
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    status: z.enum(['draft', 'published']).default('draft'),
  }),
});

/**
 * §13.3 — modelo híbrido. Toda técnica referenciada por un write-up genera su
 * página automáticamente listando la evidencia. Este archivo es opcional y
 * solo aporta la prosa de ejecución + detección que va arriba. Consecuencia
 * buscada: nunca hay enlaces rotos, y solo se escriben a fondo las técnicas
 * que interesan.
 */
const techniques = defineCollection({
  loader: glob({
    base: './src/content/techniques',
    pattern: '**/*.{md,mdx}',
  }),
  schema: z.object({
    id: attackTechnique,
    name: z.string(),
    tactic: z.string(),
    lang: z.enum(LANGS).default('en'),
  }),
});

export const collections = { writeups, projects, posts, techniques };
