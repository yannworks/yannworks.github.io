// The icons show by themselves that they move: one at a time, never a loop.
// the loose piece goes to its place, holds a moment, and slips out again. Each does it once when it
// comes well into view, and when the page has been quiet for a while one of them tries again, less
// and less often. A mouse holds the piece home by itself (icons.css); a finger does it here.
// With less motion, nothing plays.
const HOLD = 600 // 350 ms to get there (--land), then it stays
const PLAY = 960 // and back
const GAP = 600 // the breath between two of them

const calm = matchMedia('(prefers-reduced-motion: reduce)')
// After a tap, a phone keeps `:hover` where the finger was.
const hand = matchMedia('(hover: hover)').matches ? ', [data-icon]:hover' : ''
const waiting = new Set<SVGElement>()
let busy = 0

/** Plays one icon now. The openings can use it: the eyes look at an icon, it moves. */
export function playIcon(icon: Element | null | undefined) {
  if (!icon || calm.matches || icon.classList.contains('play')) return
  waiting.delete(icon as SVGElement)
  icon.classList.add('play')
  setTimeout(() => icon.classList.remove('play'), HOLD)
}

/** Somebody else is moving: an opening, or a hand on another icon. */
const taken = () => document.hidden || calm.matches || document.documentElement.matches('.opening, .flying') || !!document.querySelector(`.i-icon.play:not([data-wait] *), [data-icon]:focus-visible${hand}`)

function next() {
  if (busy || !waiting.size) return
  if (taken()) {
    busy = window.setTimeout(() => { busy = 0; next() }, GAP)
    return
  }
  const [first] = waiting
  playIcon(first)
  busy = window.setTimeout(() => { busy = 0; next() }, PLAY + GAP)
}

/** Watches every icon inside `root`. */
export function alive(root: ParentNode = document) {
  const icons = [...root.querySelectorAll<SVGElement>('[data-icon] .i-icon')]
  const inView = new Set<SVGElement>()

  // An icon the opening has already played doesn't need its turn.
  const seen = new WeakSet<Element>()
  const watch = new MutationObserver((changes) => {
    for (const { target } of changes) {
      if (!(target as Element).classList.contains('play')) continue
      seen.add(target as Element)
      waiting.delete(target as SVGElement)
    }
  })
  for (const icon of icons) watch.observe(icon, { attributes: true, attributeFilter: ['class'] })

  // The bottom of the window doesn't count: the eye isn't there yet.
  const look = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const icon = target as SVGElement
      if (isIntersecting) {
        inView.add(icon)
        if (!seen.has(icon)) waiting.add(icon)
      } else {
        inView.delete(icon)
        waiting.delete(icon)
      }
    }
    next()
  }, { rootMargin: '0px 0px -10% 0px', threshold: 1 })
  for (const icon of icons) look.observe(icon)

  // Quiet for a while: one of them, then twice as long before the next, four times at most.
  let quiet = 0
  let turns = 0
  let last: SVGElement | undefined
  const rest = () => {
    clearTimeout(quiet)
    if (turns > 3) return
    quiet = window.setTimeout(() => {
      const some = [...inView].filter((icon) => icon !== last)
      if (some.length && !waiting.size && !taken()) {
        last = some[Math.floor(Math.random() * some.length)]
        playIcon(last)
        turns++
      }
      rest()
    }, 8000 * 2 ** turns)
  }
  const stir = () => { turns = 0; rest() }
  for (const type of ['scroll', 'pointerdown', 'keydown']) addEventListener(type, stir, { passive: true })
  rest()

  // A finger on a word or a row.
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return
    const touched = (event.target as Element).closest('[data-icon], .pull-tab__trigger')
    playIcon(touched?.querySelector('.i-icon'))
  }, { passive: true })
}
