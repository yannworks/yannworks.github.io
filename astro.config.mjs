// @ts-check
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import { satteri } from '@astrojs/markdown-satteri'

// Read again each time this file is saved: Node would keep its first version until the server stops.
const { pieces } = await import(`./src/blog/markdown.ts?${Date.now()}`)

// Yann's feedback toolbar (agentation), injected only by `astro dev` so a build
// never sees it: its license covers use while building, not shipping.
// scripts/check-dist.mjs fails the build if it reaches dist/.
const feedback = fileURLToPath(new URL('./src/dev/feedback.tsx', import.meta.url))
const devFeedback = {
  name: 'dev-feedback',
  hooks: {
    /** @param {{ command: string, injectScript: (stage: 'page' | 'head-inline', content: string) => void }} options */
    'astro:config:setup': ({ command, injectScript }) => {
      if (command !== 'dev') return
      injectScript('page', `import ${JSON.stringify(feedback)}`)
    },
  },
}

// The scripts are named at the end of the page, and some only inside other scripts. Named in the head,
// they all come at once, behind the font: on a slow phone the page wakes up a second earlier.
const preload = {
  name: 'preload',
  hooks: {
    /** @param {{ dir: URL }} options */
    'astro:build:done': ({ dir }) => {
      const page = new URL('index.html', dir)
      const html = readFileSync(page, 'utf8')
      /** @type {Set<string>} */
      const scripts = new Set()
      /** @param {string} path */
      const add = (path) => {
        if (scripts.has(path)) return
        scripts.add(path)
        const code = readFileSync(new URL('.' + path, dir), 'utf8')
        for (const [, name] of code.matchAll(/(?:from|import)\s*["']\.\/([\w.-]+\.js)["']/g)) add(`/_astro/${name}`)
      }
      for (const [, path] of html.matchAll(/(?:src|component-url|renderer-url)="(\/_astro\/[^"]+\.js)"/g)) add(path)
      const links = [...scripts].map((path) => `<link rel="modulepreload" href="${path}" fetchpriority="low">`).join('')
      writeFileSync(page, html.replace('</head>', `${links}</head>`))
    },
  },
}

export default defineConfig({
  site: 'https://yannworks.github.io',
  integrations: [react(), devFeedback, preload],
  // Pairs and live experiments in a post: src/blog/README.md.
  markdown: { shikiConfig: { theme: 'github-light' }, processor: satteri({ mdastPlugins: [pieces] }) },
  // Somebody who cuts the address of a post lands on the list.
  redirects: { '/blog': '/#blog' },
  // The styles are small: inside the page, they save a trip.
  build: { inlineStylesheets: 'always' },
  // A font inside the styles would hold back the first picture of the page.
  vite: { build: { assetsInlineLimit: (/** @type {string} */ file) => (file.endsWith('.woff2') ? false : undefined) } },
  // Astro's own dev toolbar would sit next to agentation's; one overlay is enough.
  devToolbar: { enabled: false },
})
