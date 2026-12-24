// Runs after `astro build`. Fails if anything that must stay private or development-only
// reached dist/, which is what GitHub Pages will serve, or if something it needs is missing.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const DIST = new URL('../dist/', import.meta.url).pathname
const FORBIDDEN = [
  { pattern: /agentation/i, why: 'agentation is licensed for development only' },
  { pattern: /localhost|127\.0\.0\.1/, why: 'an address of this Mac' },
  { pattern: /\/Users\//, why: 'a path of this Mac' },
  { pattern: /BRIEF\.md|STATE\.md|PLAN\.md|HIS-WORDS|COPY\.md/, why: 'private project files' },
  { pattern: /dev-feedback/, why: 'the feedback toolbar' },
  { pattern: /(^|\/)(draft-|bench)|a test post/, why: 'a draft post or a test page' },
  { pattern: /__ASTRO_IMAGE_/, why: 'a picture that was never built, its place would be empty' },
  { pattern: /\[yann:/, why: 'a sentence only he can finish' },
]
// A post may name the tool with a plain link to its site. The tool itself (script, toolbar, address) stays out.
const LINK = /<a href="https:\/\/agentation\.dev\/?"[^>]*>Agentation<\/a>/g
const NEEDED = ['index.html', '404.html', 'licenses.txt', 'og.png', 'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png']

const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path)
    else files.push(path)
  }
}
walk(DIST)

const problems = []
const names = files.map((file) => file.slice(DIST.length))
for (const [i, file] of files.entries()) {
  // Text files only: a picture could match by chance.
  const text = /\.(html|js|css|svg|txt|xml|json)$/.test(file) ? readFileSync(file, 'utf8').replace(LINK, '') : ''
  for (const { pattern, why } of FORBIDDEN) {
    if (pattern.test(names[i]) || pattern.test(text)) problems.push(`${names[i]} matches ${pattern}: ${why}`)
  }
}
for (const name of NEEDED) if (!names.includes(name)) problems.push(`${name} is missing`)

const kinds = { page: /\.html$/, script: /\.js$/, font: /\.woff2$/, picture: /\.(png|svg)$/ }
for (const [kind, pattern] of Object.entries(kinds)) {
  const of = files.filter((file) => pattern.test(file))
  console.log(`${kind}s: ${of.length}, ${Math.round(of.reduce((sum, file) => sum + statSync(file).size, 0) / 1024)} KB`)
}
for (const problem of problems) console.log(`FAIL ${problem}`)
console.log(problems.length ? `check-dist: ${problems.length} problem(s)` : `check-dist: pass (${files.length} files)`)

process.exit(problems.length ? 1 : 0)
