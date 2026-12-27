import { z } from 'astro/zod';
import { parse } from 'yaml';
import raw from './cv.yaml?raw';
import type { Locale } from '../i18n';

const l10n = z.object({ en: z.string(), es: z.string() });
export type L10n = z.infer<typeof l10n>;

const cvDate = z.union([z.number(), z.string(), z.date()]).transform((value) => {
  if (value instanceof Date) return value.toISOString().slice(0, 7);
  return String(value);
});

const enlaces = z.array(z.object({ texto: l10n, url: z.url() })).default([]);

const cvSchema = z.object({
  perfil: l10n,
  ruta: z.array(z.object({ titulo: l10n, detalle: l10n, enlaces })).default([]),
  enfoque: z
    .array(z.object({ area: z.enum(['development', 'ai']), titulo: l10n, texto: l10n, enlaces }))
    .default([]),
  ubicacion: l10n,
  educacion: z
    .array(
      z.object({
        titulo: l10n,
        institucion: z.string(),
        inicio: cvDate,
        fin: cvDate.nullable().default(null),
        nota: l10n.optional(),
      }),
    )
    .default([]),
  certificaciones: z
    .array(
      z.object({
        nombre: z.string(),
        emisor: z.string(),
        fecha: cvDate,
        estado: z.enum(['obtenida', 'en-curso', 'planeada']),
        url: z.url().nullable().default(null),
      }),
    )
    .default([]),
  experiencia: z
    .array(
      z.object({
        rol: l10n,
        empresa: z.string().optional(),
        inicio: cvDate,
        fin: cvDate.nullable().default(null),
        logros: z.array(l10n).default([]),
      }),
    )
    .default([]),
  skills: z
    .array(
      z.object({
        categoria: l10n,
        items: z.array(z.union([z.string(), l10n])).min(1),
      }),
    )
    .default([]),
  roadmap: z
    .array(
      z.object({
        hito: l10n,
        estado: z.enum(['hecho', 'en-curso', 'pendiente']),
        objetivo: cvDate.nullable().default(null),
      }),
    )
    .default([]),
});

export type CV = z.infer<typeof cvSchema>;

const parsed = cvSchema.safeParse(parse(raw));

if (!parsed.success) {
  throw new Error(
    `src/data/cv.yaml no valida contra el schema:\n${parsed.error.issues
      .map((issue) => `  · ${issue.path.join('.') || '(raíz)'}: ${issue.message}`)
      .join('\n')}`,
  );
}

export const cv: CV = parsed.data;

export function pick(value: L10n | string, lang: Locale): string {
  return typeof value === 'string' ? value : value[lang];
}

export function formatRange(inicio: string, fin: string | null, presentLabel: string): string {
  return `${inicio} — ${fin ?? presentLabel}`;
}
