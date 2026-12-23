import { getCollection, type CollectionEntry } from 'astro:content'
import type { Post } from './blog/Posts'
import { glue } from './blog/glue'

/** The posts that are published, newest first. Drafts show up in `npm run dev` only. */
export async function getPosts() {
  const posts = await getCollection('blog', ({ data }) => !(import.meta.env.PROD && data.draft))
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
}

export const day = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).toLowerCase()

/** How long it takes to read, at 220 words a minute. */
export const minutes = (markdown = '') =>
  Math.max(1, Math.round((markdown.replace(/\]\([^)]*\)/g, '').match(/[\p{L}\d]\S*/gu)?.length ?? 0) / 220))

/** What a row of the list needs. The title and the line stay as the post writes them. */
export const row = ({ id, data }: CollectionEntry<'blog'>): Post =>
  ({ href: `/blog/${id}/`, title: glue(data.title), line: data.line && glue(data.line), date: day(data.date), icon: data.icon })
