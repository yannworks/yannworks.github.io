// What moves in a post. Each piece is already in the HTML (markdown.ts); this puts a hand on it.

import { chats } from './chat'
import { skills } from './skill'

/** An experiment starts when the reader gets near it. React comes with the first one. */
function live(figure: HTMLElement) {
  const near = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return
    near.disconnect()
    if (import.meta.env.DEV) {
      // Vite's hot reload for React, which Astro only sets up for its own islands.
      const refresh = '/@react-refresh'
      const { injectIntoGlobalHook } = await import(/* @vite-ignore */ refresh)
      injectIntoGlobalHook(window)
      Object.assign(window, { $RefreshReg$: () => {}, $RefreshSig$: () => (type: unknown) => type })
    }
    const { show } = await import('./live')
    show(figure)
  }, { rootMargin: '600px' })
  near.observe(figure)
}

/** A button of a pair. The CSS works alone; with this, Enter presses it too, and a quick tap still
    lasts long enough to see the difference. */
const LONG = 160
function press(button: HTMLElement) {
  let since = 0
  let later = 0
  const down = () => {
    clearTimeout(later)
    since = performance.now()
    button.dataset.press = ''
  }
  const up = () => {
    clearTimeout(later)
    later = window.setTimeout(() => delete button.dataset.press, LONG - (performance.now() - since))
  }
  button.addEventListener('pointerdown', (event) => { if (!event.button) down() })
  button.addEventListener('keydown', ({ key, repeat }) => { if (!repeat && (key === 'Enter' || key === ' ')) down() })
  for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur']) button.addEventListener(type, up)
}

/** The icons of a pair. Each does its move once when the reader gets to it, one after the other: that's
    what says they can be pressed. Then once per press, to the end. With less motion, only the press. */
const TURN = 1100
function icons(papers: HTMLElement[]) {
  const play = (icon: Element) => {
    if (icon.classList.contains('play')) return
    icon.classList.add('play')
    // The piece goes home and holds (icons.css).
    setTimeout(() => icon.classList.remove('play'), 600)
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const inView = new Set<Element>()
  let free = 0
  const look = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) {
        inView.delete(target)
        continue
      }
      inView.add(target)
      // The paper comes in first (enter.css), then its icon has its turn.
      const now = performance.now()
      free = Math.max(now + 450, free)
      setTimeout(() => {
        // Gone already, or pressed before its turn.
        if (!inView.has(target) || calm.matches) return
        look.unobserve(target)
        play(target.firstElementChild!)
      }, free - now)
      free += TURN
    }
  }, { threshold: 0.9 })

  for (const picture of papers) {
    // Until here it's a plain picture: a button that does nothing is worse than none.
    const paper = document.createElement('button')
    paper.type = 'button'
    paper.className = picture.className
    const caption = picture.nextElementSibling!
    const [label, alt] = [caption.textContent!, picture.ariaLabel!]
    paper.ariaLabel = label === alt ? label : `${label}: ${alt}`
    paper.append(...picture.childNodes)
    picture.replaceWith(paper)
    paper.addEventListener('click', () => {
      look.unobserve(paper)
      inView.delete(paper)
      play(paper.firstElementChild!)
    })
    look.observe(paper)
  }
}

/** A picture that never comes leaves a card with its description. */
function card(image: HTMLImageElement) {
  const lost = () => { image.dataset.lost = '' }
  image.addEventListener('error', lost)
  if (!image.hasAttribute('src') || (image.complete && !image.naturalWidth)) lost()
}

/** A drawing plays its movement once, when most of it can be seen. Less motion is in the drawing's own CSS. */
function drawn(drawing: HTMLElement) {
  const look = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    look.disconnect()
    drawing.querySelector('svg')?.classList.add('play')
  }, { threshold: 0.6 })
  look.observe(drawing)
}

export function pieces(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-drawn]').forEach(drawn)
  root.querySelectorAll<HTMLElement>('.live').forEach(live)
  root.querySelectorAll<HTMLElement>('.side .button').forEach(press)
  skills(root)
  chats(root)
  icons([...root.querySelectorAll<HTMLElement>('[data-play]')])
  root.querySelectorAll<HTMLImageElement>('.piece img').forEach(card)
}
