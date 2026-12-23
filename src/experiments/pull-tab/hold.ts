// A drawer that closes near the end of the page makes it shorter than where you are, and the browser pulls
// everything down to the new end, the row you're pressing first. So the page lends itself the room it's about
// to lose. What you scroll away from is taken back out of sight. The rest would stay as a hole under the last
// line: once the hand has gone, the page slides down into it. A hand that rests on a row may press it again, so
// there it waits longer, about a second after the last press or movement, and then slides too.
import { ENTER, SLIDE, advance, frames, jump, lessMotion, spring } from '../../motion'

let lent = 0
/** The drawers on their way, and what each one takes from the page. */
const moving = new Map<object, number>()

/** What a hand points at because it may press it. */
const HELD = ':is(a, button, .pull-tab__item):hover'
/** The hand is a mouse, so it's still there when nothing is pressed. A finger isn't, nor is a key. */
let mouse = false
let pressed = false
let timer = 0
/** It waits for a hand that rests on something. */
let resting = false
/** What's left to slide, and where that puts the page. */
const left = spring(0, 0.4)
let at = -1

const below = () => document.documentElement.scrollHeight - innerHeight - scrollY

function lend(px: number) {
  const next = Math.max(0, Math.ceil(px))
  if (next === lent) return
  if (!lent) for (const [type, react] of hand) addEventListener(type, react as EventListener, { capture: true, passive: true })
  lent = next
  document.body.style.paddingBottom = lent ? `${lent}px` : ''
  if (lent) return
  for (const [type, react] of hand) removeEventListener(type, react as EventListener, { capture: true })
  stay()
}

/** This drawer moves, and the page may lose `px` of its height. One more, because heights aren't whole numbers. */
export function hold(who: object, px = 0) {
  moving.set(who, px)
  stay()
  if (!px) return
  const all = [...moving.values()].reduce((sum, one) => sum + one, 0)
  lend(Math.max(lent, lent + all + 1 - below()))
}

/** It has arrived. */
export function free(who: object) {
  moving.delete(who)
  trim()
  wait()
}

/** Takes back what's out of sight. */
function trim() {
  if (lent && !moving.size) lend(lent - Math.max(0, below()))
}

/* The way down: a page that slides, like everything heavy here. */

const { run, stop } = frames((dt) => {
  // Its real end, at every picture: a drawer can fill up meanwhile.
  const end = document.documentElement.scrollHeight - lent - innerHeight
  const more = advance(left, dt, SLIDE)
  scrollTo({ top: Math.max(0, end) + left.x, behavior: 'instant' })
  at = scrollY
  lend(left.x)
  return more && lent > 0
})

/** Right where it is. */
function stay() {
  clearTimeout(timer)
  timer = 0
  stop()
  at = -1
}

const held = () => mouse && !!document.querySelector(HELD)

/** Goes down when the hand has been away for a moment: it may only be on its way to another row, or press twice.
    Three times that while it rests on a row. */
function wait() {
  stay()
  if (!lent || pressed || moving.size) return
  resting = held()
  timer = window.setTimeout(slide, resting ? 3 * ENTER : ENTER)
}

function slide() {
  timer = 0
  trim()
  if (!lent) return
  jump(left, lent)
  left.to = 0
  if (lessMotion()) jump(left)
  run()
}

/* What the hand does, while some room is lent. */

let [x, y] = [0, 0]
const hand: [string, (e: never) => void][] = [
  ['pointermove', (e: PointerEvent) => {
    // The page moved under it: that's not the hand.
    if (e.pointerType === 'touch' || (e.screenX === x && e.screenY === y)) return
    ;[x, y] = [e.screenX, e.screenY]
    mouse = true
    if (!e.buttons) pressed = false
    // On its way down already: only a press stops it.
    if (at < 0 && (!timer || resting || held())) wait()
  }],
  // Out of the window.
  ['mouseout', (e: MouseEvent) => {
    if (e.relatedTarget) return
    mouse = false
    if (at < 0) wait()
  }],
  // It scrolls: the row is somewhere else anyway.
  ['wheel', () => {
    mouse = false
    wait()
  }],
  ['scroll', () => {
    if (at >= 0 && Math.abs(scrollY - at) < 2) return
    trim()
    wait()
  }],
]

/** Always: a drawer only hears that it closes after the press. */
if (typeof window !== 'undefined') {
  const on = (types: string[], react: (e: never) => void) => {
    for (const type of types) addEventListener(type, react as EventListener, { capture: true, passive: true })
  }
  on(['pointerdown'], (e: PointerEvent) => {
    pressed = true
    mouse = e.pointerType !== 'touch'
    ;[x, y] = [e.screenX, e.screenY]
    stay()
  })
  // A finger that scrolls is cancelled long before it leaves: `touchend` says when.
  on(['pointerup', 'pointercancel'], (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    pressed = false
    wait()
  })
  on(['touchend', 'touchcancel'], (e: TouchEvent) => {
    pressed = e.touches.length > 0
    wait()
  })
  on(['keydown'], () => {
    mouse = false
    if (at < 0) wait()
  })
}
