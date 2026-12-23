// A post is one Markdown file in src/content/blog/. Its name is its address:
// my-post.md is served at /blog/my-post/. Front matter:
//
//   ---
//   title: The title
//   line: What it's about, in a few words
//   date: 2026-12-30
//   icon: experiments   # optional: a name from src/icons, one per post. a pencil without it
//   draft: true         # optional: shown by `npm run dev`, never built
//   ---
//
// What a post can hold (a pair to press, a live experiment…): src/blog/README.md.
// The dev server keeps a post as it was made until its text changes, or this file's. After a change in
// src/blog/markdown.ts: save astro.config.mjs, then change one of the two.
// Files named draft-* stay on this computer (see .gitignore), and a build doesn't even read them.
import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { keep } from '../scripts/keep.mjs'

// Not the dev server: leave its files as they are.
if (import.meta.env.PROD) keep()

const blog = defineCollection({
  loader: glob({ pattern: import.meta.env.PROD ? ['*.md', '!draft-*'] : '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    line: z.string().optional(),
    date: z.coerce.date(),
    icon: z.string().optional(),
    draft: z.boolean().default(false),
  }),
})

export const collections = { blog }
