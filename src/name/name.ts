// The leg of the last n: it stands under a hand, and slips as soon as the hand leaves. While it's out,
// its empty place shows in dashes.
// It moves by itself. An opening only calls arrive() to choose the moment; without a call, the leg
// gives way when the opening is over.
import { ANSWER, FALL } from '../motion'

const LEAN = 34
const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const name = document.querySelector<HTMLElement>('.name')
const leg = name?.querySelector<SVGRectElement>('.name-leg')
const place = name?.querySelector<SVGRectElement>('.name-place')

let angle = root.classList.contains('opening') ? 0 : LEAN
let frame = 0
let wait = 0
let over: (() => void) | undefined

/** Its lowest corner stays on the floor at every angle, and the hip slides out from under the arch. */
function set(to: number) {
  angle = to
  const r = (to * Math.PI) / 180
  if (!leg || !place) return
  leg.style.transform = `translate(${(36 * to) / LEAN}px, ${288 - 59 * Math.sin(r) - 288 * Math.cos(r)}px) rotate(${-to}deg)`
  place.style.opacity = `${0.55 * Math.max(0, Math.min(1, to / 14 - 0.6))}`
}

function stop() {
  cancelAnimationFrame(frame)
  clearTimeout(wait)
  over?.()
  over = undefined
}

function run(ms: number, step: (t: number) => void, then?: () => void) {
  let from: number | undefined
  const tick = (now: number) => {
    from ??= now
    const t = Math.min(1, (now - from) / ms)
    step(t)
    if (t < 1) frame = requestAnimationFrame(tick)
    else then?.()
  }
  frame = requestAnimationFrame(tick)
}

/** Back under the arch. */
function stand(then?: () => void) {
  const from = angle
  if (calm.matches || !from) {
    set(0)
    then?.()
  } else run(ANSWER, (t) => set(from * (1 - t) ** 3), then)
}

/** It gives way, the foot stops on the floor and rebounds once. */
function slip(then?: () => void) {
  if (calm.matches) {
    set(LEAN)
    then?.()
  } else run(FALL, (t) => set(t < 0.55 ? LEAN * (t / 0.55) ** 2 : LEAN - 140 * (t - 0.55) * (1 - t)), then)
}

/** The name is whole, then its last leg gives way: 0.6 s. Resolves when it's at rest, or cut short. */
export function arrive() {
  stop()
  return new Promise<void>((done) => {
    if (!leg) return done()
    over = done
    stand(() => {
      leg.style.fill = calm.matches ? '' : 'currentColor'
      wait = window.setTimeout(() => {
        leg.style.fill = ''
        slip(stop)
      }, calm.matches ? 0 : 140)
    })
  })
}

/** At rest now, for an opening that's cut short. */
export function settle() {
  stop()
  if (leg) leg.style.fill = ''
  set(LEAN)
}

if (name && leg) {
  // An opening that never called arrive(): the leg waits for it to be over.
  if (!angle) {
    const watch = new MutationObserver(() => {
      if (root.classList.contains('opening')) return
      watch.disconnect()
      if (!leg.style.transform) void arrive()
    })
    watch.observe(root, { attributeFilter: ['class'] })
  }

  const hold = () => {
    stop()
    leg.style.fill = ''
    stand()
  }
  const leave = (after: number) => {
    clearTimeout(wait)
    wait = window.setTimeout(slip, after)
  }
  name.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') hold() })
  name.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') leave(260) })
  name.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return
    hold()
    leave(700)
  })
}
