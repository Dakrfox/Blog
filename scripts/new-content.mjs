#!/usr/bin/env node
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
  fail(`Slug inválido: "${slug}". Debe ser kebab-case en inglés.`);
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
attackTechniques: []
summary: >-
  TODO
status: draft
---

## TODO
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
console.log('\n  Siguientes pasos:');
console.log('    1. Escribir. Cerrar en detección si perspective es offensive o both.');
console.log('    2. Etiquetar técnicas ATT&CK con la nomenclatura exacta.');
console.log('    3. Correr la lista de verificación antes de publicar (ver CLAUDE.md).');
console.log('    4. Cambiar status a published.');
console.log('    5. npm run build en local antes de hacer push.\n');
