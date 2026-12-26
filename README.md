# Personal site

Security portfolio and technical hub: extended CV, write-ups, projects, and a
blog. Built as a fully static site — no server, no database, no backend.

Live at: _pending domain_

## Why it looks like this

The site is organized around MITRE ATT&CK rather than around a red team /
blue team split. That division is an organizational artifact, not a division
of knowledge: you cannot build competent detection without understanding how a
technique executes, and you cannot run a useful offensive test without
understanding what gives it away. `perspective` (`offensive` / `defensive` /
`both`) is a filter on the indexes, not a section in the navigation.

Editorial rule: every offensive write-up closes on detection — the query, the
rule, the log source, and the conditions under which it fails.

## Stack

- [Astro](https://astro.build) — static output, content collections validated
  with Zod at build time
- Tailwind CSS v4
- Cloudflare Pages

No runtime JavaScript except the write-up index filters. No third-party
resources at all: fonts are self-hosted, which is what makes the strict CSP in
`public/_headers` (`default-src 'none'`) sustainable.

## Local development

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
npm run check    # type checking
```

## Adding content

```bash
npm run new -- writeup "slug-in-english"   # also: project, post
```

Creates the folder and the frontmatter skeleton with `status: draft`. A
write-up without `attackTechniques` fails the build on purpose, unless
`attackNote` explains why no technique applies: consistent
ATT&CK tagging from the first article is what makes the coverage matrix
possible later.

Conventions and the pre-publication checklist are in [CLAUDE.md](CLAUDE.md).

## Structure

```
src/
  content.config.ts   Zod schemas for writeups / projects / posts / techniques
  config.ts           navigation thresholds, contact, site constants
  i18n/               locales, translations, path helpers
  data/cv.yaml        single source of truth for the CV
  styles/tokens.css   design tokens
  pages/[lang]/       routes, explicit language prefix on all of them
public/
  _headers            CSP, HSTS
  fonts/              self-hosted WOFF2, latin subset
```
