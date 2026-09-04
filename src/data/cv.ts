import { z } from 'astro/zod';
import { parse } from 'yaml';
import raw from './cv.yaml?raw';
import type { Locale } from '../i18n';

/* §3.4 / D-04 — `cv.yaml` es la fuente única de verdad.
 *
 * Se valida con Zod igual que las colecciones (§3.6): si el CV se desestructura,
 * el build falla en vez de renderizar una trayectoria a medias. Sin esto se
 * terminan manteniendo tres versiones desincronizadas del CV en cuestión de
 * meses. */

const l10n = z.object({ en: z.string(), es: z.string() });
export type L10n = z.infer<typeof l10n>;

/** Fechas del CV: año (`2023`), año-mes (`2024-02`) o trimestre (`2026-Q4`).
 *  YAML convierte `2024-02-01` a Date, así que se normaliza todo a string. */
const cvDate = z.union([z.number(), z.string(), z.date()]).transform((value) => {
  if (value instanceof Date) return value.toISOString().slice(0, 7);
  return String(value);
});

const cvSchema = z.object({
  perfil: l10n,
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
        empresa: z.string(),
        inicio: cvDate,
        /** null = actualidad. */
        fin: cvDate.nullable().default(null),
        logros: z.array(l10n).default([]),
      }),
    )
    .default([]),
  skills: z
    .array(
      z.object({
        categoria: l10n,
        items: z.array(z.string()).min(1),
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
    `src/data/cv.yaml no valida contra el schema (§3.4):\n${parsed.error.issues
      .map((issue) => `  · ${issue.path.join('.') || '(raíz)'}: ${issue.message}`)
      .join('\n')}`,
  );
}

export const cv: CV = parsed.data;

/** Elige la variante de idioma de un campo de texto libre. */
export function pick(value: L10n, lang: Locale): string {
  return value[lang];
}

/** `2024-02` → `2024-02`; `null` → etiqueta de actualidad. */
export function formatRange(inicio: string, fin: string | null, presentLabel: string): string {
  return `${inicio} — ${fin ?? presentLabel}`;
}
