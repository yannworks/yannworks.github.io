// A group chat that plays again at the pace of whoever reads it. Scrolling is all there is to do: the next
// message is being typed at the bottom of the window, and comes when it's reached. Once a message has been
// read, the drawing (the picture of the group) is the one they had at that moment; going back up goes back in
// time. The last word is his. It waits in the field, and the reader sends it.
import './chat.css'

/** How far from the bottom of the window a message comes, and where it has been read. */
const COMES = 0.14
const READ = 0.27
/** The bubble he sends is nearly in its place: now the drawing can answer. */
const LANDED = 260

function chat(figure: HTMLElement) {
  const lines = [...figure.querySelectorAll<HTMLElement>('.chat__line')]
  const things = [...figure.querySelectorAll<HTMLElement>('.chat__thing')]
  const label = figure.querySelector('.chat__name')!
  const send = figure.querySelector<HTMLButtonElement>('.chat__send')
  const start = lines.find((line) => line.dataset.shows)
  if (!start) return
  const his = send ? lines.at(-1)! : undefined
  const theirs = lines.filter((line) => line !== his)
  const read = new Set<Element>()
  let shown = start

  const show = (line: HTMLElement) => {
    if (line === shown) return
    shown = line
    label.textContent = line.dataset.now!
    const names = line.dataset.shows!.split(' ')
    const here = things.filter((thing) => names.includes(thing.dataset.thing!))
    const come = here.filter((thing) => 'out' in thing.dataset)
    const place = (thing: HTMLElement) => {
      if (names.length > 1) thing.dataset.side = names[0] === thing.dataset.thing ? 'left' : 'right'
      else delete thing.dataset.side
    }
    for (const thing of things) {
      delete thing.dataset.lands
      thing.toggleAttribute('data-covered', come.length > 0 && !here.includes(thing))
    }
    // A new one starts just above its own place, not where it was the last time.
    for (const thing of come) {
      thing.style.transition = 'none'
      thing.dataset.above = ''
      place(thing)
    }
    if (come.length) void figure.offsetWidth
    for (const thing of come) {
      thing.style.transition = ''
      thing.dataset.lands = ''
      delete thing.dataset.above
    }
    for (const thing of things) thing.toggleAttribute('data-out', !here.includes(thing))
    here.forEach(place)
  }

  /** The drawing after the last message that was read, with none missing before it. */
  const now = () => {
    const unread = lines.findIndex((line) => !read.has(line))
    show(lines.slice(0, unread < 0 ? undefined : unread).findLast((line) => line.dataset.shows) ?? start)
  }

  const dots = document.createElement('span')
  dots.className = 'chat__dots'
  dots.ariaHidden = 'true'
  dots.innerHTML = [0, 1, 2].map((i) => `<i style="--i:${i}"></i>`).join('')
  const type = () => {
    const next = theirs.find((line) => !('come' in line.dataset))
    if (!next) dots.remove()
    else if (dots.parentElement !== next) {
      dots.style.top = `${next.querySelector<HTMLElement>('.chat__text')!.offsetTop}px`
      next.append(dots)
    }
  }

  let looks: IntersectionObserver[] = []
  const watch = () => {
    looks.forEach((look) => look.disconnect())
    // At the very end of a page the last message may never come up that far: the lines go down to it.
    const under = document.documentElement.scrollHeight - scrollY - theirs.at(-1)!.getBoundingClientRect().bottom - 1
    const line = (part: number) => `100000px 0px ${-Math.max(0, Math.min(innerHeight * part, under))}px`
    looks = [
      new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) if (isIntersecting) (target as HTMLElement).dataset.come = ''
        type()
        // What was already there when the page opened doesn't arrive.
        if (!('ready' in figure.dataset)) requestAnimationFrame(() => { figure.dataset.ready = '' })
      }, { rootMargin: line(COMES) }),
      new IntersectionObserver((entries) => {
        for (const { target, intersectionRatio } of entries) read[intersectionRatio > 0.97 ? 'add' : 'delete'](target)
        now()
      }, { rootMargin: line('sent' in figure.dataset ? 0 : READ), threshold: 0.98 }),
    ]
    for (const look of looks) for (const each of theirs) look.observe(each)
  }
  new ResizeObserver(watch).observe(document.documentElement)

  send?.addEventListener('click', () => {
    send.hidden = true
    // From now on everything in the window has been read.
    figure.dataset.sent = ''
    watch()
    his!.dataset.come = ''
    // The button is gone: whoever used the keyboard goes on from the message.
    his!.tabIndex = -1
    his!.focus({ preventScroll: true })
    // Sent before the message above it was read: what he chooses from shows up first.
    theirs.forEach((line) => read.add(line))
    now()
    setTimeout(() => {
      read.add(his!)
      now()
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : LANDED)
  })
}

export const chats = (root: ParentNode) => root.querySelectorAll<HTMLElement>('.chat').forEach(chat)
