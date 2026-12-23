// How everything on this site moves: three springs, five durations, one curve. Pick by what the thing
// is doing, never by how fast you'd like it. The CSS has the same names in motion.css, and nothing
// else writes a duration, a curve or a spring.
//
// `response` is about how many seconds it takes. `damping` 1 stops on its place, under 1 goes past it once.

export type How = { response: number; damping: number }

/** It answers a hand: a look, a lean, a petal under the finger, what folds back when you leave. */
export const HAND: How = { response: 0.16, damping: 1 }
/** It was let go, it's light, and it lands in its place: petals that open, the loose piece of an icon. */
export const LAND: How = { response: 0.3, damping: 0.75 }
/** It's heavy and it slides on something: a drawer, a steel tape, a sheet of paper, a page. It never bounces. */
export const SLIDE: How = { response: 0.36, damping: 1 }

/** The exceptions: real objects that behave otherwise. */
export const REAL = {
  /** A sticker thrown on a desk glides further than a hand would push it, and turns a little too far. */
  thrown: { response: 0.4, damping: 0.85 },
  spun: { response: 0.4, damping: 0.7 },
  /** Vinyl peeled off or slapped down snaps. */
  snap: { response: 0.2, damping: 0.55 },
  /** The steel blade of a tape measure shivers when nobody holds it any more. */
  steel: { response: 0.27, damping: 0.36 },
} satisfies Record<string, How>
// On 23 December Yann chose the original gem clip. Its slide, ring and dip keep their own spring
// values and fixed integration steps in experiments/gem-clip/clip.ts.
// Two more stay in their own files: the ball of the globe (a bearing, and
// friction: globe/globe.js) and the tape's return (a wound spring pulls all the way: TapeMeasure.tsx).

/** Milliseconds, as in motion.css. */
export const PRESS = 100
export const ANSWER = 160
export const MOVE = 240
export const ENTER = 360
export const APART = 45
/** The leg of his name isn't moved by anybody: it falls, hits the floor and rebounds once. */
export const FALL = 460
export const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)'

/** `rest` is how near its place counts as there, in its own unit. */
export type Spring = { x: number; v: number; to: number; rest: number }

export const spring = (x: number, rest = 0.01): Spring => ({ x, v: 0, to: x, rest })

export function jump(s: Spring, to = s.to) {
  s.x = s.to = to
  s.v = 0
}

/** Moves `s` by `dt` seconds towards `s.to`, from wherever it is and at the speed it has. True while it's
    still moving. It's the exact answer of the equation and not small steps: the same path at 30, 60 or
    120 pictures a second, and nothing explodes after a long one. */
export function advance(s: Spring, dt: number, { response, damping }: How) {
  const w = (2 * Math.PI) / response
  const x = s.x - s.to
  if (damping < 1) {
    const wd = w * Math.sqrt(1 - damping * damping)
    const fade = Math.exp(-damping * w * dt)
    const cos = Math.cos(wd * dt)
    const sin = Math.sin(wd * dt) / wd
    s.x = s.to + fade * (x * cos + (s.v + damping * w * x) * sin)
    s.v = fade * (s.v * cos - (damping * w * s.v + w * w * x) * sin)
  } else {
    const fade = Math.exp(-w * dt)
    const b = s.v + w * x
    s.x = s.to + fade * (x + b * dt)
    s.v = fade * (s.v - w * b * dt)
  }
  if (Math.abs(s.x - s.to) < s.rest && Math.abs(s.v) < s.rest * 10) {
    jump(s)
    return false
  }
  return true
}

/** Calls `tick` on every picture while it returns true. `run` starts it, and does nothing if it's going. */
export function frames(tick: (dt: number) => boolean) {
  let frame = 0
  let last = 0
  const loop = (now: number) => {
    // The window was away: it goes on from here, it doesn't catch up.
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.1)
    last = now
    frame = tick(dt) ? requestAnimationFrame(loop) : 0
  }
  return {
    run() {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    },
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
    },
  }
}

/** How fast a hand was going when it let go, in units a second. It stopped first: 0. */
export function letGo(trail: { at: number; t: number }[], now: number) {
  const b = trail[trail.length - 1]
  const a = trail.find((p) => b.t - p.t <= 100) ?? b
  return b.t > a.t && now - b.t < 60 ? ((b.at - a.at) / (b.t - a.t)) * 1000 : 0
}

export const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
