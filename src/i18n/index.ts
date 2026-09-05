import es from '../data/ui.es.json';
import en from '../data/ui.en.json';

export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

const dictionaries: Record<Locale, Record<string, string>> = { es, en };

export type UIKey = keyof typeof en;

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

export function assertLocale(value: unknown): Locale {
  if (!isLocale(value)) throw new Error(`Idioma no soportado: ${String(value)}`);
  return value;
}

export function otherLocale(lang: Locale): Locale {
  return lang === 'es' ? 'en' : 'es';
}

export function useTranslations(lang: Locale) {
  return function t(key: UIKey | string, vars?: Record<string, string | number>): string {
    let value = dictionaries[lang][key] ?? dictionaries[DEFAULT_LOCALE][key] ?? key;
    if (vars) {
      for (const [name, replacement] of Object.entries(vars)) {
        value = value.replaceAll(`{${name}}`, String(replacement));
      }
    }
    return value;
  };
}

export function usePlural(lang: Locale) {
  const t = useTranslations(lang);
  return function tn(baseKey: string, count: number, vars?: Record<string, string | number>) {
    return t(`${baseKey}.${count === 1 ? 'one' : 'other'}`, { count, ...vars });
  };
}

export function localePath(lang: Locale, ...segments: string[]): string {
  const path = segments
    .flatMap((segment) => segment.split('/'))
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join('/');
  return path ? `/${lang}/${path}/` : `/${lang}/`;
}

export const SECTIONS = ['about', 'writeups', 'projects', 'blog', 'coverage'] as const;
export type Section = (typeof SECTIONS)[number];

export function sectionFromPath(pathname: string): Section | 'home' | null {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return null;
  const [maybeLang, section] = parts;
  if (!isLocale(maybeLang)) return null;
  if (!section) return 'home';
  return (SECTIONS as readonly string[]).includes(section) ? (section as Section) : null;
}
