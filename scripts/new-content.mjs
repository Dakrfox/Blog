#!/usr/bin/env node
/**
 * §13.4 / §13.5 — `npm run new -- <tipo> "<slug-en-ingles>"`
 *
 * Crea la carpeta y el `index.<lang>.md` con el frontmatter esqueleto y
 * `status: draft`. Existe para que el etiquetado ATT&CK y la convención de
 * nombres sean el camino por defecto y no algo que haya que recordar: §3.5
 * advierte que retroetiquetar decenas de write-ups es prohibitivamente caro.
 *
 * Convenciones que impone (§13.2):
 *   · carpeta por entrada, no archivo suelto (las capturas viven al lado)
 *   · sufijo de idioma en el nombre, no subcarpetas en/ y es/
 *   · slug en inglés y kebab-case, sin importar el idioma del contenido
 *   · la fecha vive en el frontmatter, nunca en el nombre del archivo
 */
import { mkdir, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';

const TYPES = ['writeup', 'project', 'post'];
const DIRS = { writeup: 'writeups', project: 'projects', post: 'posts' };

const [type, slug, langArg = 'en'] = process.argv.slice(2);

function fail(message) {
  console.error(`\n  ${message}\n`);
  console.error('  Uso: npm run new -- <writeup|project|post> "slug-en-ingles" [en|es]\n');
  process.exit(1);
}

if (!TYPES.includes(type)) fail(`Tipo desconocido: ${type ?? '(ninguno)'}`);
if (!slug) fail('Falta el slug.');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  fail(`Slug inválido: "${slug}". Debe ser kebab-case en inglés (§13.2).`);
}
if (!['en', 'es'].includes(langArg)) fail(`Idioma inválido: ${langArg}`);

const today = new Date().toISOString().slice(0, 10);

const TEMPLATES = {
  writeup: `---
title: TODO
date: ${today}
perspective: TODO   # offensive | defensive | both
platform: TODO
difficulty: TODO    # easy | medium | hard
tools: []
attackTechniques: []   # T1059.001 — sin esto el build falla, y es intencional (§3.6)
summary: >-
  TODO
status: draft
---

## TODO

<!-- Si \`perspective\` es offensive o both, este artículo DEBE cerrar en
     detección: la query, la regla, la fuente de log, y las condiciones en las
     que falla (§2.4). Un write-up que termina en "y así se ejecuta" es
     contenido de aficionado. -->
`,
  project: `---
title: TODO
perspective: TODO   # offensive | defensive | both
status: activo      # activo | pausado | archivado
stack: []
repoUrl: null
startDate: ${today}
lastUpdated: ${today}
relatedWriteups: []
attackTechniques: []
summary: >-
  TODO
draft: true
---

<!-- §13.6 — los proyectos son documentos vivos, no publicaciones fechadas.
     Cuando el proyecto avance, actualizar este archivo y \`lastUpdated\`; no
     crear una entrada nueva. -->

## TODO
`,
  post: `---
title: TODO
date: ${today}
tags: []
summary: >-
  TODO
status: draft
---

<!-- §13.5 — sin ATT&CK y sin perspective, solo tags. La verificación de OPSEC
     de §13.7 aplica igual: un post sobre el trabajo diario puede filtrar
     tanto como un write-up técnico. -->

## TODO
`,
};

const dir = join('src', 'content', DIRS[type], slug);
const file = join(dir, `index.${langArg}.md`);

try {
  await access(file);
  fail(`Ya existe: ${file}`);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

await mkdir(dir, { recursive: true });
await writeFile(file, TEMPLATES[type], 'utf8');

console.log(`\n  Creado  ${file}`);
console.log('\n  Siguientes pasos (§13.4):');
console.log('    1. Escribir. Cerrar en detección si perspective es offensive o both.');
console.log('    2. Etiquetar técnicas ATT&CK con la nomenclatura exacta.');
console.log('    3. Correr la lista de verificación de §13.7 (ver CLAUDE.md).');
console.log('    4. Cambiar status a published.');
console.log('    5. npm run build en local antes de hacer push.\n');
