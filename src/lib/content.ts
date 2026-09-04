import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n';

/* Acceso a colecciones. Un solo sitio decide qué es público y cómo se parte
 * el id, para que no haya dos criterios distintos conviviendo. */

export type Writeup = CollectionEntry<'writeups'>;
export type Project = CollectionEntry<'projects'>;
export type Post = CollectionEntry<'posts'>;

/** Los ids son `<lang>/<slug>` (ver `generateId` en content.config.ts). */
export function splitId(id: string): { lang: Locale; slug: string } {
  const index = id.indexOf('/');
  return { lang: id.slice(0, index) as Locale, slug: id.slice(index + 1) };
}

export function translationKeyOf(entry: { id: string; data: { translationKey?: string } }): string {
  return entry.data.translationKey ?? splitId(entry.id).slug;
}

/**
 * §13.4 paso 6: los borradores se excluyen en producción y se ven en
 * desarrollo. `import.meta.env.PROD` es la única condición; no hay flag manual
 * que alguien pueda olvidar apagar.
 */
const isPublished = (status: 'draft' | 'published') => import.meta.env.DEV || status === 'published';

export async function getWriteups(lang?: Locale): Promise<Writeup[]> {
  const entries = await getCollection('writeups', (entry) => isPublished(entry.data.status));
  const filtered = lang ? entries.filter((entry) => splitId(entry.id).lang === lang) : entries;
  return filtered.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getProjects(lang?: Locale): Promise<Project[]> {
  const entries = await getCollection('projects', (entry) => import.meta.env.DEV || !entry.data.draft);
  const filtered = lang ? entries.filter((entry) => splitId(entry.id).lang === lang) : entries;
  // §13.6: documentos vivos, ordenados por última actualización.
  return filtered.sort((a, b) => b.data.lastUpdated.getTime() - a.data.lastUpdated.getTime());
}

export async function getPosts(lang?: Locale): Promise<Post[]> {
  const entries = await getCollection('posts', (entry) => isPublished(entry.data.status));
  const filtered = lang ? entries.filter((entry) => splitId(entry.id).lang === lang) : entries;
  return filtered.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** Técnicas ATT&CK distintas con evidencia publicada. Alimenta el umbral de
 *  la sección de cobertura (§12) y, en fase 6, la matriz. */
export async function getCoveredTechniques(): Promise<string[]> {
  const [writeups, projects] = await Promise.all([getWriteups(), getProjects()]);
  const techniques = new Set<string>();
  for (const entry of [...writeups, ...projects]) {
    for (const technique of entry.data.attackTechniques) techniques.add(technique);
  }
  return [...techniques].sort();
}

/**
 * §4.3 — el switch de idioma busca el par de traducción. Si no existe no
 * falla: devuelve null y la página muestra el aviso más el índice.
 */
export async function findTranslation(
  collection: 'writeups' | 'projects' | 'posts',
  entry: { id: string; data: { translationKey?: string } },
  target: Locale,
): Promise<{ slug: string } | null> {
  const key = translationKeyOf(entry);
  const getter = { writeups: getWriteups, projects: getProjects, posts: getPosts }[collection];
  const candidates = await getter(target);
  const match = candidates.find((candidate) => translationKeyOf(candidate) === key);
  return match ? { slug: splitId(match.id).slug } : null;
}
