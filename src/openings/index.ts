// The slot for the openings. It waits until the page can move, mounts the globe, and hands the
// page to the opening: src/openings/orbit/opening.ts, with its opening.css and first.js next to it.
// Before the first frame, First.astro has put `opening` on <html>, only when an opening will play.
import make from './orbit/opening'
import { mount } from '../globe/globe.js'
import { places } from '../places/places'
import { alive } from '../icons/alive'
import { enter } from '../enter'

export type Page = {
  /** The desk globe: home(), wake(push), hurry(), tower(up). See src/globe/globe.js. */
  globe: ReturnType<typeof mount>
  /** What stands on it: sink(now), raise(name). See src/places/places.ts. */
  places: ReturnType<typeof places>
  /** The button in the sentence. Its eyes (lids and pupils) belong to the opening, always. */
  button: HTMLButtonElement
  /** Matches when the visitor asked for less motion. */
  calm: MediaQueryList
  /** Plays again, on a page that's awake: play(true). */
  again: () => void
  /** The opening is over, everything is at rest: `opening` leaves <html>. */
  done: () => void
}
export type Opening = {
  /** Starts, with `opening` still on <html>. With `again`, the page is awake and the class isn't there. */
  play: (again: boolean) => void
  /** Somebody wants the page: at rest in under 200 ms, then done(). */
  finish: () => void
  /** The button was pressed, and nothing was playing. */
  press: (event: MouseEvent) => void
}
export type MakeOpening = (page: Page) => Opening

declare global {
  interface Window {
    /** From First.astro: stops its time limit and its listeners. */
    openingStarts?: () => void
  }
}

const ASKS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
const root = document.documentElement
const how = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const wait = (ms: number) => new Promise<void>((go) => setTimeout(go, ms))
const once = (target: EventTarget, type: string) => new Promise<void>((go) => target.addEventListener(type, () => go(), { once: true }))
const frame = () => new Promise((go) => requestAnimationFrame(go))

/** The list becomes React's while nothing moves yet. If that takes too long, it happens meanwhile. */
async function hydrated() {
  const island = document.querySelector('astro-island[ssr]')
  if (island) await once(island, 'astro:hydrate')
  await frame()
}

async function start() {
  await Promise.race([Promise.all([document.fonts.ready, hydrated()]), wait(500)])
  if (document.hidden) await once(document, 'visibilitychange')
  window.openingStarts?.()
  if (scrollY > 2 || calm.matches) root.classList.remove('opening')

  const button = document.querySelector<HTMLButtonElement>('.lead .snooze-button')!
  const desk = document.querySelector<HTMLElement>('.globe')!
  const things = places(desk)
  // It comes with its things in the ball.
  if (root.classList.contains('opening')) things.sink(true)
  const globe = mount(desk, things)
  things.on(globe)
  let playing = false
  let limit = 0
  let events = new AbortController()
  let entered = false

  /** The page is awake: what's under the window waits for you to come down. */
  function awake() {
    if (entered) return
    entered = true
    enter(document.querySelectorAll('section > h2, .drawers .pull-tab__front, .drawers [data-state="open"] .stage, .posts li'))
  }
  function done() {
    playing = false
    clearTimeout(limit)
    events.abort()
    root.classList.remove('opening')
    awake()
  }
  function finish() {
    if (!playing) return
    // Only the first ask counts, and it always ends.
    events.abort()
    clearTimeout(limit)
    limit = window.setTimeout(done, 600)
    opening.finish()
  }
  function begin(again: boolean) {
    if (playing) return
    playing = true
    events = new AbortController()
    const { signal } = events
    for (const type of ASKS) addEventListener(type, finish, { capture: true, passive: true, signal })
    addEventListener('pagehide', finish, { signal })
    // Dragging the scroll bar sends none of these. After a reload the browser may put the old place back
    // while this plays: that's its first scroll, in one jump, and nobody asked for anything.
    let from = scrollY
    let back = !again && how === 'reload'
    addEventListener('scroll', () => {
      if (back) from = scrollY
      back = false
      if (Math.abs(scrollY - from) > 40) finish()
    }, { passive: true, signal })
    calm.addEventListener('change', finish, { signal })
    limit = window.setTimeout(finish, 8000)
    try {
      opening.play(again)
    } catch (error) {
      done()
      throw error
    }
  }

  // The press that cuts an opening short isn't a press on the button.
  let cut = false
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { cut = playing }, { capture: true, passive: true })
  const opening = make({ globe, places: things, button, calm, done, again: () => begin(true) })
  button.addEventListener('click', (event) => {
    if (!playing && !cut) opening.press(event)
  })

  // Pointing at « france », touching it or reaching it with the keyboard brings France
  // to the top of the ball, and an eiffel tower rises there until the hand leaves.
  const france = document.querySelector<HTMLElement>('.france')!
  let down = 0
  const up = () => {
    clearTimeout(down)
    if (playing) return
    globe.tower(true)
  }
  const leave = (after = 0) => {
    clearTimeout(down)
    down = window.setTimeout(() => globe.tower(false), after)
  }
  france.addEventListener('pointerenter', up)
  france.addEventListener('pointerleave', (event) => leave(event.pointerType === 'mouse' ? 0 : 3000))
  france.addEventListener('focus', () => { if (france.matches(':focus-visible')) up() })
  france.addEventListener('blur', () => leave())

  alive()
  if (root.classList.contains('opening')) begin(false)
  else awake()
}

start()
