// What a post can hold besides text, with nothing to import. How to write each one: README.md.
// Runs when the Markdown becomes HTML (astro.config.mjs), so the page arrives complete.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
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
    ? '(min-width: 1000px) 432px, (min-width: 656px) 290px, (min-width: 600px) calc(50vw - 38px), calc(100vw - 32px)'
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

/** A button an agent made (skill/), in a frame of its own. The page adds two things to the file: its paper
    shows through, and `data-press` can stand for :active, so a press on one is seen on all (skill.ts). */
const made = Object.fromEntries(['without', 'name-only', 'with'].map((name) => [name, readFileSync(new URL(`./skill/${name}.html`, import.meta.url), 'utf8')]))
function frame(name: string, title: string) {
  const file = pick('button', name, made).replace(/:active\b/g, ':is(:active,[data-press])')
    .replace('</head>', '<style>html{overflow:hidden}body{background:none}</style></head>')
  const source = file.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return `<div class="side__paper"><iframe class="skill" title="${safe(title)}" srcdoc="${source}"></iframe></div>`
}

type Chat = {
  day: string
  who: Record<string, { does?: string; sign?: string; me?: boolean }>
  said: { who: string; at: string; text: string; shows?: string[]; now?: string; alt?: string }[]
}

/** The files of a folder that end like this, by name. None if there's no folder. */
const inside = (folder: URL, end: string) =>
  Object.fromEntries((existsSync(folder) ? readdirSync(folder) : []).filter((file) => file.endsWith(end)).map((file) => [file.slice(0, -end.length), new URL(encodeURIComponent(file), folder)]))

/** The five agents Astra drew. Whoever speaks in a chat, and `![](bot:lead)` in front of a name in a table. */
const BOTS = new URL('./bots/', import.meta.url)

/** Real messages, and the drawing as it was after each one. They live in the post's own folder: `chat:mug` in
    my-post.md is my-post/mug.json, with the drawings it names beside it. Without a script every message is there
    and its drawing under it; with one, the drawing is the picture of the group (chat.ts). */
function chat(name: string, about: string, post?: URL) {
  const folder = new URL(`${post?.href.replace(/\.md$/, '')}/`)
  const { day, who, said }: Chat = JSON.parse(readFileSync(pick('chat', name, inside(folder, '.json')), 'utf8'))
  const [drawings, signs] = [inside(folder, '.svg'), inside(BOTS, '.svg')]
  const draw = (drawing: string) => readFileSync(pick('drawing', drawing, drawings), 'utf8').replace('<svg', '<svg aria-hidden="true"')
  const words = (text: string) => safe(text).replace(/\[…\]/g, '<span class="chat__cut">$&</span>')
  // Whoever speaks, on a pale circle of their own color.
  const face = (svg: string) => `<span class="chat__face" style="--of:${svg.match(/fill="(#\w+)"/)?.[1] ?? '#8a8a8d'}" aria-hidden="true">${svg}</span>`
  const hour = (at: string) => Number(at.slice(0, 2)) + Number(at.slice(3)) / 60

  const lines = said.map(({ who: name, at, text, shows, now, alt }, i) => {
    const { does, sign, me } = pick('person in this chat', name, who)
    const [before, after] = [said[i - 1], said[i + 1]]
    // The time stands in the middle when a while has passed, like in the real one. Otherwise beside the message.
    const later = !before || hour(at) - hour(before.at) > 1
    const time = `<time>${at}</time>`
    const job = does && !said.slice(0, i).some((one) => one.who === name) ? `, ${safe(does)}` : ''
    const last = after?.who !== name
    return `<li class="chat__line${me ? ' chat__line--me' : ''}${last ? ' chat__line--last' : ''}"${shows ? ` data-shows="${shows.join(' ')}" data-now="${safe(now ?? '')}"` : ''}>`
      + (later ? `<p class="chat__when">${before ? '' : `<b>${safe(day)}</b> `}${time}</p>` : '')
      + `<p class="chat__who${me || before?.who === name ? ' chat__heard' : ''}">${safe(name)}${job}</p>`
      + (sign ? face(readFileSync(pick('sign', sign, signs), 'utf8')) : '')
      + `<p class="chat__text">${words(text)}</p>${later ? '' : time}`
      + (shows ? `<div class="chat__then" role="img" aria-label="${safe(alt ?? now ?? '')}">${shows.map(draw).join('')}</div>` : '')
      + '</li>'
  })

  const start = said.find(({ shows }) => shows)
  const things = [...new Set(said.flatMap(({ shows }) => shows ?? []))].map((thing) =>
    `<div class="chat__thing" data-thing="${thing}"${start?.shows?.includes(thing) ? '' : ' data-out'}>${draw(thing)}</div>`)
  // The last word is mine: it waits in the field, and whoever reads sends it.
  const end = said.at(-1)!
  const field = who[end.who].me
    ? `<div class="chat__field"><button type="button" class="chat__send" aria-label="Send ${safe(end.who)}’s last message"><span>${words(end.text)}</span><svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="14"/><path d="M14 21V7.8M8.4 13.2 14 7.6l5.6 5.6"/></svg></button></div>`
    : ''
  return `<figure class="piece chat"><div class="chat__app"><div class="chat__group" aria-hidden="true"><div class="chat__faces">${things.join('')}</div><p class="chat__name">${safe(start?.now ?? '')}</p></div>`
    + `<div class="chat__talk"><ol class="chat__said" role="list">${lines.join('')}</ol>${field}</div></div>${caption(about)}</figure>`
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

    // `![](bot:lead)`: a small character in front of a name. The name says it, so it's hidden from a screen reader.
    image(node) {
      const name = node.url.match(/^bot:(.+)$/)?.[1]
      if (name) return html(`<span class="bot" aria-hidden="true">${readFileSync(pick('character', name, inside(BOTS, '.svg')), 'utf8').replace(/\n\s*/g, '')}</span>`)
    },

    // A line made of pictures only: one picture, or a pair (more than two go two by two). `try:` is a live piece.
    // (`slow:` and `css slow` are how the first draft said `try:` and `css pair`.)
    paragraph(node, ctx) {
      const images = node.children.filter((child) => child.type === 'image')
      const alone = node.children.every((child) => child.type === 'image' || child.type === 'break' || (child.type === 'text' && !child.value.trim()))
      if (!images.length || !alone || images[0].url.startsWith('bot:')) return
      const [first] = images

      const live = first.url.match(/^(?:try|slow):(.+)$/)?.[1]
      if (live) {
        const { icon } = pick('experiment', live, Object.fromEntries(experiments.map((e) => [e.slug, e])))
        ctx.replaceNode(node, html(`<figure class="piece live" data-try="${live}" data-i-tone="${icons[icon].hue}"><div class="stage" data-stage="${live}"></div>${caption(first.alt)}</figure>`))
        return
      }
      const talk = first.url.match(/^chat:(.+)$/)?.[1]
      if (talk) {
        ctx.replaceNode(node, html(chat(talk, first.alt ?? '', ctx.fileURL)))
        return
      }
      // A drawing that explains, from the post's own folder: `draw:why` is why.svg. It holds its last picture, and
      // plays its movement once when the reader gets there (pieces.ts).
      const drawn = first.url.match(/^draw:(.+)$/)?.[1]
      if (drawn) {
        const folder = new URL(`${ctx.fileURL?.href.replace(/\.md$/, '')}/`)
        const svg = readFileSync(pick('drawing', drawn, inside(folder, '.svg')), 'utf8').replace(/ role="img"| aria-label="[^"]*"/g, '').replace('<svg', '<svg aria-hidden="true"')
        ctx.replaceNode(node, html(`<figure class="piece drawn"><div role="img" aria-label="${safe(first.alt ?? '')}" data-drawn>${svg}</div>${caption(first.title)}</figure>`))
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
        const button = image.url.match(/^skill:(.+)$/)?.[1]
        if (button) return html(side(`side-${++ids}`, image.title ?? '', frame(button, image.alt ?? '')))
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
