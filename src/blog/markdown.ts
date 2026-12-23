// What a post can hold besides text, with nothing to import. How to write each one: README.md.
// Runs when the Markdown becomes HTML (astro.config.mjs), so the page arrives complete.
import { defineMdastPlugin, type MdastNode } from 'satteri'

// Read again with this file each time astro.config.mjs is saved: Node would keep their first version
// until the server stops, and a new icon in a post wouldn't exist.
const now = `?${Date.now()}`
const { experiments } = (await import(`../data/experiments.ts${now}`)) as typeof import('../data/experiments.ts')
const { icons } = (await import(`../icons/icons.js${now}`)) as typeof import('../icons/icons.js')
const { refused } = (await import(`./refused.ts${now}`)) as typeof import('./refused.ts')

const html = (value: string) => ({ type: 'html', value }) as MdastNode
/** Text for HTML, with the apostrophes the rest of the post has. */
const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/(?<=\p{L})'(?=\p{L})/gu, '’')
const caption = (text?: string | null) => (text ? `<figcaption>${safe(text)}</figcaption>` : '')

/** How wide a picture is shown (post.css), so a phone doesn't get the one of a big screen. Astro makes the sizes in between. */
const shown = (many: boolean) => ({
  layout: 'constrained',
  sizes: many
    ? '(min-width: 1000px) 432px, (min-width: 656px) 290px, calc(50vw - 22px)'
    : '(min-width: 1920px) and (min-height: 1100px) 1095px, (min-width: 1000px) 876px, (min-width: 656px) 592px, calc(100vw - 32px)',
})

/** Something that doesn't exist is a mistake in the post: say what does. */
function pick<T>(kind: string, name: string, all: Record<string, T>) {
  if (!Object.hasOwn(all, name)) throw new Error(`there's no ${kind} called « ${name} ». there are: ${Object.keys(all).join(', ')}`)
  return all[name]
}

/** One side of a pair. `inside` is a small button that obeys his CSS, or an icon (a picture until pieces.ts makes it a button). */
const side = (id: string, label: string, inside: string, css = '') =>
  `<figure class="side" id="${id}">${css && `<style>${css}</style>`}${inside}<figcaption id="${id}-is">${safe(label)}</figcaption></figure>`

/** The two sides of a pair written in CSS. A comment alone on its line starts a side and is its label;
    what comes before the first one belongs to both. */
function sides(css: string) {
  const [both, ...rest] = css.split(/^\/\*[ \t]*(.+?)[ \t]*\*\/[ \t]*$/m)
  if (rest.length !== 4) throw new Error(`a pair has two sides, each one starts with its label alone on a line, like /* Only the color */. this one has ${rest.length / 2}:\n${css}`)
  return [0, 2].map((i) => ({ label: rest[i], css: both + rest[i + 1] }))
}

/** The CSS of one button, for that button only. Keyframes can't be nested, they stay outside.
    `data-press` is a press that also works with Enter and lasts long enough to be seen (pieces.ts). */
function only(id: string, css: string) {
  const frames: string[] = []
  const rules = css.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, (block) => (frames.push(block), ''))
  return `${frames.join('')}#${id}{${rules.replace(/:active\b/g, ':is(:active,[data-press])')}}`
}

export const pieces = () => {
  let ids = 0

  return defineMdastPlugin({
    name: 'pieces',

    // [yann: …] is something only he can write. It shows, and check-dist refuses it.
    text(node) {
      if (!node.value.includes('[yann:')) return
      return html(safe(node.value).replace(/\[yann:[^\]]*\]/g, '<mark class="yours">$&</mark>'))
    },

    // A line made of pictures only: one picture, or a pair (more than two go two by two). `try:` is a live piece.
    // (`slow:` and `css slow` are how the first draft said `try:` and `css pair`.)
    paragraph(node, ctx) {
      const images = node.children.filter((child) => child.type === 'image')
      const alone = node.children.every((child) => child.type === 'image' || child.type === 'break' || (child.type === 'text' && !child.value.trim()))
      if (!images.length || !alone) return
      const [first] = images

      const live = first.url.match(/^(?:try|slow):(.+)$/)?.[1]
      if (live) {
        const { icon } = pick('experiment', live, Object.fromEntries(experiments.map((e) => [e.slug, e])))
        ctx.replaceNode(node, html(`<figure class="piece live" data-try="${live}" data-i-tone="${icons[icon].hue}"><div class="stage" data-stage="${live}"></div>${caption(first.alt)}</figure>`))
        return
      }
      const many = images.length > 1
      const figures = images.flatMap((image) => {
        const icon = image.url.match(/^icon:(refused\/)?(.+)$/)
        if (icon) {
          const id = `side-${++ids}`
          const drawing = icon[1] ? pick('refused icon', icon[2], refused) : pick('icon', icon[2], icons as Record<string, { svg: string }>).svg
          return html(side(id, image.title ?? image.alt ?? '', `<div class="side__paper" role="img" aria-label="${safe(image.alt ?? '')}" data-play>${drawing}</div>`))
        }
        return [
          html(`<figure class="${many ? 'side' : 'piece picture'}">`),
          { type: 'paragraph', children: [{ ...image, title: null, data: { ...image.data, hProperties: shown(many) } }] } as MdastNode,
          html(`${caption(image.title)}</figure>`),
        ]
      })
      ctx.replaceNode(node, many ? [html(`<div class="piece pair">`), ...figures, html('</div>')] : figures)
    },

    // ```css pair: two buttons, each one obeys its half of the code under them.
    // ```text: « these » hold on to their word.
    code(node, ctx) {
      if (node.lang === 'text') {
        const value = node.value.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')
        if (value !== node.value) ctx.replaceNode(node, { ...node, value })
        return
      }
      if (node.lang !== 'css' || !/\b(pair|slow)\b/.test(node.meta ?? '')) return
      const buttons = sides(node.value).map(({ label, css }) => {
        const id = `side-${++ids}`
        return side(id, label, `<div class="side__paper"><button type="button" class="button" aria-describedby="${id}-is">Save</button></div>`, only(id, css))
      })
      ctx.replaceNode(node, [html(`<div class="piece pair">${buttons.join('')}</div>`), { ...node, meta: null }])
    },
  })
}
