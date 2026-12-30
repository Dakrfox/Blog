import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n';

export type Writeup = CollectionEntry<'writeups'>;
export type Project = CollectionEntry<'projects'>;
export type Post = CollectionEntry<'posts'>;

export const AREAS = ['security', 'development', 'ai'] as const;
export type Area = (typeof AREAS)[number];

export function splitId(id: string): { lang: Locale; slug: string } {
  const index = id.indexOf('/');
  return { lang: id.slice(0, index) as Locale, slug: id.slice(index + 1) };
}

export function translationKeyOf(entry: { id: string; data: { translationKey?: string } }): string {
  return entry.data.translationKey ?? splitId(entry.id).slug;
}

export type FollowUp = Writeup['data']['followUps'][number];

export function latestFollowUp(entry: Writeup): FollowUp | undefined {
  return entry.data.followUps.toSorted((a, b) => b.date.getTime() - a.date.getTime())[0];
}

/** Fecha de la última parte añadida o, si no hay, la de publicación. */
export function updatedAt(entry: Writeup): Date {
  return latestFollowUp(entry)?.date ?? entry.data.date;
}

/** Áreas del artículo y de todas sus partes, sin repetir. */
export function areasOf(entry: Writeup | Project): Area[] {
  const extra = entry.collection === 'writeups' ? entry.data.followUps.flatMap((part) => part.areas) : [];
  return [...new Set([entry.data.area, ...extra])];
}

export const isoDay = (date: Date) => date.toISOString().slice(0, 10);

const isPublished = (status: 'draft' | 'published') => import.meta.env.DEV || status === 'published';

export async function getWriteups(lang?: Locale): Promise<Writeup[]> {
  const entries = await getCollection('writeups', (entry) => isPublished(entry.data.status));
  const filtered = lang ? entries.filter((entry) => splitId(entry.id).lang === lang) : entries;
  return filtered.sort((a, b) => updatedAt(b).getTime() - updatedAt(a).getTime());
}

/** Entradas en `lang`; si no hay ninguna traducida, las que existan en otro idioma. */
export async function getWriteupsOrFallback(lang: Locale): Promise<Writeup[]> {
  const localized = await getWriteups(lang);
  return localized.length > 0 ? localized : getWriteups();
}

export async function getProjects(lang?: Locale): Promise<Project[]> {
  const entries = await getCollection('projects', (entry) => import.meta.env.DEV || !entry.data.draft);
  const filtered = lang ? entries.filter((entry) => splitId(entry.id).lang === lang) : entries;
  return filtered.sort((a, b) => b.data.lastUpdated.getTime() - a.data.lastUpdated.getTime());
}

export async function getPosts(lang?: Locale): Promise<Post[]> {
  const entries = await getCollection('posts', (entry) => isPublished(entry.data.status));
  const filtered = lang ? entries.filter((entry) => splitId(entry.id).lang === lang) : entries;
  return filtered.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getCoveredTechniques(): Promise<string[]> {
  const [writeups, projects] = await Promise.all([getWriteups(), getProjects()]);
  const techniques = new Set<string>();
  for (const entry of [...writeups, ...projects]) {
    for (const technique of entry.data.attackTechniques) techniques.add(technique);
  }
  return [...techniques].sort();
}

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
