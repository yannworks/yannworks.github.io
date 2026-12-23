import { SLIDE, advance, frames, lessMotion, spring } from './motion'

let trip: AbortController | undefined

/** One page, one destination: it slides like a drawer, and gives way to a hand, a key, or any scroll that isn't
    its own. `now`: a key was pressed, and a key doesn't wait. */
export function glide(to: number, arrive?: () => void, now = false) {
  trip?.abort()
  const page = spring(scrollY, 0.4)
  page.to = to
  if (to === page.x || now || lessMotion()) {
    if (to !== page.x) scrollTo({ top: to, behavior: 'instant' })
    arrive?.()
    return
  }

  const ask = trip = new AbortController()
  let at = scrollY
  const loop = frames((dt) => {
    if (scrollY !== at) { ask.abort(); return false }
    const moving = advance(page, dt, SLIDE)
    scrollTo({ top: page.x, behavior: 'instant' })
    at = scrollY
    if (!moving) {
      ask.abort()
      arrive?.()
    }
    return moving
  })
  ask.signal.addEventListener('abort', loop.stop, { once: true })
  for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown']) {
    addEventListener(type, () => ask.abort(), { capture: true, passive: true, signal: ask.signal })
  }
  loop.run()
}

/** The page moves just enough to show the whole drawer of a row, its grip and its last line included. One that's
    taller than the window starts at the top. The drawer has its full height even while its panel hides it. */
export function reveal(row: HTMLElement, now = false) {
  const box = row.getBoundingClientRect()
  const panel = row.querySelector('.pull-tab__panel')!
  const drawer = panel.querySelector('.pull-tab__drawer')!
  const height = box.height - panel.getBoundingClientRect().height + drawer.getBoundingClientRect().height
  const top = scrollY + box.top
  const end = Math.ceil(top + height - innerHeight)
  // From further down the page (the flask is always at hand), it comes back up, with some air above the row.
  const start = Math.round(top - parseFloat(getComputedStyle(row).scrollMarginTop))
  glide(height > innerHeight ? Math.round(top) : Math.max(end, Math.min(scrollY, Math.max(start, 0))), undefined, now)
}
