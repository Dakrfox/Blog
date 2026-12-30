import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const LANGS = ['en', 'es'] as const;
const PERSPECTIVE = ['offensive', 'defensive', 'both'] as const;

const AREA = ['security', 'development', 'ai'] as const;

const attackTechnique = z
  .string()
  .regex(/^T\d{4}(\.\d{3})?$/, 'ID ATT&CK inválido. Formato esperado: T1059 o T1059.001');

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

const localized = {
  title: z.string(),
  lang: z.enum(LANGS).optional(),
  translationKey: z.string().optional(),
  summary: z.string().max(280),
  area: z.enum(AREA).default('security'),
};

const writeups = defineCollection({
  loader: glob({
    base: './src/content/writeups',
    pattern: '**/index.{en,es}.{md,mdx}',
    generateId: idFromLocalizedEntry('writeups'),
  }),
  schema: ({ image }) => z.object({
    ...localized,
    cover: image().optional(),
    date: z.coerce.date(),
    perspective: z.enum(PERSPECTIVE),
    platform: z.string(),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    tools: z.array(z.string()).default([]),
    attackTechniques: z.array(attackTechnique),
    attackNote: z.string().trim().min(1).optional(),
    status: z.enum(['draft', 'published']).default('draft'),
    /** Partes añadidas después al mismo artículo. `anchor` es el id de su h2. */
    followUps: z.array(z.object({
      part: z.number().int().min(2),
      title: z.string(),
      date: z.coerce.date(),
      areas: z.array(z.enum(AREA)).min(1),
      summary: z.string().max(280),
      cover: image().optional(),
      anchor: z.string(),
    })).default([]),
  }).refine((data) => data.attackTechniques.length > 0 || data.attackNote, {
    path: ['attackTechniques'],
    message: 'Falta la técnica ATT&CK. Si ninguna aplica, explica el motivo en attackNote (§3.6).',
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
