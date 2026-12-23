// His globe falls onto the page with his icons circling it. It spins up, they leave one after the other,
// each from where the turn lets it go, and land at their word, which makes room for them.
//
// first.js has the fall, the ring and the cutting of the text: it runs before the first frame. The text comes
// in with opening.css and is still when the icons fly.
// Times are in ms from the moment the ball starts to spin. To retime the opening, change the numbers here.
import './first.js'
import { playIcon } from '../../icons/alive'
import { arrive, settle } from '../../name/name'
import { eyes } from '../eyes'
import type { MakeOpening } from '..'

const START = 300          // the ball starts to spin this long after the first frame: it's still falling
const SPIN_UP = 500        // the ring goes from its drift to full speed
const FREE = 120           // none leaves before this: the globe has just landed
const LAST = 1000          // when the last icon that leaves on the left lets go: the ring turns as fast as that takes
const CALL = 620           // pressed again: how long before 0 the icons go back up
const BALL = [400, 800, 2150] // the globe: at full speed, starts to slow down, France is home. One turn in all.
const ROOM = 150           // the text starts to move this long before its icon lands
const SNAP = 220           // an icon's loose piece starts to go home this long before the icon lands
const OWN = 960 - SNAP     // and has slipped out again this long after (icons/alive.ts)
const EARLY = 24           // degrees: beside the globe, the last two icons let go this much earlier
const HIT = [430, 400]     // the first icon runs into the name's leg, then falls to its word

/** Where on the ring an icon lets go (degrees past the front), how it comes in (px a second, right and
    down, for a globe 113 px wide), how much it turns on the way, how much closer to us it passes, how hard it's flung (1: as fast as the ring). */
type Way = { gate: number; into: [number, number]; spin: number; close: number; fling: number }
const WAYS: Record<string, Way> = {
  websites: { gate: 228, into: [-160, 520], spin: 0, close: 40, fling: 1 },
  github: { gate: 243, into: [-420, 330], spin: -360, close: 24, fling: 1 },
  experiments: { gate: 288, into: [-440, -400], spin: 0, close: 32, fling: 2.8 },
  ai: { gate: 290, into: [-300, -480], spin: 0, close: 34, fling: 2.4 },
  x: { gate: 294, into: [-660, 80], spin: 0, close: 22, fling: 2 },
}
type Place = { x: number; y: number; size: number; z: number; lean: number; level: number; flat?: number }
type Moon = {
  el: HTMLElement; ico: HTMLElement; sign: HTMLElement; name: string; big: number; 
  start: number; tails: HTMLElement[] | null; said: HTMLElement | null; room: number; runs: Animation[]
}
declare global {
  interface Window {
    moons: {
      DRIFT: number; list: Moon[]; layer: HTMLElement | null
      globe: { x: number; y: number; r: number; wide: number; icon: number; over: number }
      place: (moon: Moon, turn: number) => Place
      track: (moon: Moon, at: (ms: number) => Place, length: number) => void
      still: () => () => void; bob: (ms: number) => number
      build: () => void; cut: () => void; close: () => void; clear: () => void
    }
  }
}

const TAU = 2 * Math.PI, DEG = TAU / 360
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (k: number) => k * k * (3 - 2 * k)
/** From p to q in one movement: it leaves with the speed a and arrives with the speed b (both over the whole way). */
const curve = (p: number, a: number, q: number, b: number, k: number) => {
  const k2 = k * k, k3 = k2 * k
  return (2 * k3 - 3 * k2 + 1) * p + (k3 - 2 * k2 + k) * a + (3 * k2 - 2 * k3) * q + (k3 - k2) * b
}
const OUT = 'cubic-bezier(.23,1,.32,1)', SCOOT = 'cubic-bezier(.3,1.32,.5,1)'

const make: MakeOpening = ({ globe, places: things, button, calm, again, done }) => {
  const root = document.documentElement, M = window.moons, eye = eyes(button)

  // ---- the globe turns once and slows down on France
  const turnBall = (() => {
    const [full, slow, end] = BALL, speed = (t: number) => smooth(clamp(t / full)) * (1 - smooth(clamp((t - slow) / (end - slow))))
    const way = [0]
    for (let t = 0; t < end; t += 5) way.push(way[way.length - 1] + speed(t + 2.5))
    return (t: number) => way[Math.min(way.length - 1, Math.round(clamp(t, 0, end) / 5))] / way[way.length - 1]
  })()
  /** The globe as it is at t, with its speed, so that a hand or hurry() can take over from there. */
  const ball = (t: number) => globe.turn(-TAU * turnBall(t), (-TAU * (turnBall(t + 10) - turnBall(t - 10))) / 0.02)

  // ---- the plan: when each icon leaves, how it flies, when it lands
  type Flight = { moon: Moon; land: number; hit: number }
  let flights: Flight[] = [], landed = 0, speed = 4 // radians a second
  /** How far the ring has turned since 0, in radians. */
  const turned = (t: number) => {
    const s = t / 1000, up = SPIN_UP / 1000
    if (t <= 0) return M.DRIFT * s
    const k = Math.min(1, s / up)
    return M.DRIFT * s + (speed - M.DRIFT) * (up * (k ** 3 - k ** 4 / 2) + Math.max(0, s - up))
  }
  function plan(from: number, since: number, called: boolean) {
    flights = []
    const drifted = (M.DRIFT * since) / 1000
    const { r } = M.globe
    const way = (moon: Moon) => WAYS[moon.name]
    const late = M.list.at(-1)!, all = way(late).gate * DEG - late.start - drifted
    speed = M.DRIFT + (all - (M.DRIFT * LAST) / 1000) / ((LAST - SPIN_UP / 2) / 1000)
    // The sentence's icons pass under the words, and behind the first one: on a phone they fly right where it hits the name.
    const beside = (x: number, y: number, size: number) => Math.hypot(x - M.globe.x, y - M.globe.y) > r * 1.14 + size / 2
    for (const moon of M.list) {
      const { gate, into, spin, close, fling } = way(moon)
      const at = (t: number) => {
        const p = M.place(moon, moon.start + drifted + turned(t))
        return called ? p : { ...p, y: p.y + M.bob(t + since) }
      }
      // Beside the globe, the last two go for the end of the text, and would cross its two long lines to get there.
      // They let go a little earlier, come down between those lines and the ball, and turn once they're under them.
      const around = innerWidth >= 1000 && (moon.name === 'ai' || moon.name === 'x')
      // It leaves when the turn has brought it to its gate.
      let goal = (gate - (around ? EARLY : 0)) * DEG - moon.start - drifted
      while (goal < turned(FREE)) goal += TAU
      let leave = FREE
      while (turned(leave) < goal) leave += 2
      const p = at(leave), q = at(leave + 1)
      const box = moon.ico.getBoundingClientRect(), home = { x: box.left + box.width / 2 + scrollX, y: box.top + box.height / 2 + scrollY }
      const far = Math.hypot(home.x - p.x, home.y - p.y), length = clamp(340 + far * 0.36, 440, 640)
      const scale = r / 113
      const down = (k: number) => curve(p.y, (q.y - p.y) * length * fling, home.y, (into[1] * scale * length) / 1000, k)
      const near = (k: number) => curve(p.size, (q.size - p.size) * length * 0.7, box.width, 0, k) + close * scale * Math.sin(Math.PI * k) ** 2
      let turn = 0, lane = 0
      if (around) {
        // Where those lines end once their own icon is in: until then what follows it is shifted by its room.
        const long = M.list.filter((other) => other.name === 'websites' || other.name === 'github').flatMap(({ tails, room }) => (tails ?? []).map((el) => {
          const { right, bottom } = el.getBoundingClientRect()
          return { right: right - room, bottom }
        }))
        const under = Math.max(...long.map((l) => l.bottom)) + scrollY
        while (turn < 0.7 && down(turn) - near(turn) * 0.45 < under) turn += 0.01
        lane = Math.max(...long.map((l) => l.right)) + scrollX + near(turn) * 0.65 // its loose piece sticks out on the left
      }
      const fly = (t: number): Place => {
        const k = clamp((t - leave) / length), y = down(k), size = near(k)
        const go = (q.x - p.x) * length, come = (into[0] * scale * length) / 1000
        const x = !turn ? curve(p.x, go * fling, home.x, come, k)
          : k < turn ? curve(p.x, go * turn * 0.4, lane, 0, k / turn) : curve(lane, 0, home.x, come * (1 - turn), (k - turn) / (1 - turn))
        const lean = p.lean * (1 - smooth(k)) + spin * smooth(k)
        return { x, y, size, z: 0, lean, level: beside(x, y, size) ? (k > (moon.said ? 0.86 : 0.94) ? 1 : -2) : p.z < 0 ? -2 : 30 }
      }
      // Called back: up from its word, into its place on the ring.
      const go = from + flights.length * 14, join = Math.min(-20, go + 430), ring = at(join), next = at(join + 1)
      const rise = (t: number): Place => {
        const k = clamp((t - go) / (join - go)), h = join - go
        const x = curve(home.x, 0, ring.x, (next.x - ring.x) * h, k), y = curve(home.y, -260 * scale, ring.y, (next.y - ring.y) * h, k), size = curve(box.width, 0, ring.size, (next.size - ring.size) * h, k)
        return { x, y, size, z: 0, lean: ring.lean * smooth(k), level: beside(x, y, size) ? -1 : ring.level }
      }
      // The first one goes for the name first: the leg gives way, and it bounces off to its word.
      const wall = moon.name === 'websites' ? leg() : null
      const [go1, go2] = HIT, wx = wall ? wall.x + box.width * 0.62 : 0
      const knock = (t: number): Place => {
        const first = t < leave + go1, k = first ? (t - leave) / go1 : clamp((t - leave - go1) / go2)
        const big = box.width * 1.2
        return {
          x: first ? curve(p.x, (q.x - p.x) * go1, wx, -0.62 * (p.x - wx), k) : curve(wx, 0.9 * (home.x - wx) + 60 * scale, home.x, 0.5 * (home.x - wx), k),
          y: first ? curve(p.y, (q.y - p.y) * go1, wall!.y, 30 * scale, k) : curve(wall!.y, -90 * scale, home.y, 1.7 * (home.y - wall!.y), k),
          size: first ? curve(p.size, (q.size - p.size) * go1 * 0.7, big, 0, k) + close * scale * Math.sin(Math.PI * k) ** 2 : curve(big, 0, box.width, 0, k),
          z: 0, lean: first ? p.lean * (1 - smooth(k)) - 14 * k ** 4 : curve(-14, 150, 0, 0, k), level: first && !beside(p.x, p.y, p.size) && k < 0.2 ? -2 : k > 0.94 ? 1 : -1,
        }
      }
      const land = leave + (wall ? go1 + go2 : length)
      const path = (t: number) => (called && t < join ? rise(t) : t < leave ? at(t) : wall ? knock(t) : fly(t))
      M.track(moon, (ms) => path(ms + from), land - from)
      flights.push({ moon, land, hit: wall ? leave + go1 : 0 })
    }
    landed = Math.max(...flights.map((f) => f.land))
  }

  /** Where the last leg of the drawn name stands when it's whole. Null when the name is plain text. */
  function leg() {
    const drawing = document.querySelector('.name-leg')?.closest('svg')?.getBoundingClientRect()
    return drawing?.width ? { x: drawing.left + scrollX + drawing.width * 0.893, y: drawing.top + scrollY + drawing.height * 0.56 } : null
  }

  // ---- the words make room
  const shift = (x: number) => `translateX(${x.toFixed(2)}px)`
  /** The word gives its icon a place: what comes after slides over, and stops as the icon lands. */
  function makeRoom(moon: Moon) {
    for (const tail of moon.tails ?? []) {
      tail.classList.remove('away')
      tail.animate([{ transform: shift(moon.room) }, { transform: 'none' }], { duration: 420, easing: SCOOT })
    }
    // A mark's word is squeezed by what comes after it, and its key lands on it.
    if (moon.said) {
      const { said } = moon, whole = said.offsetWidth
      said.animate([{ transform: 'none' }, { transform: `scaleX(${Math.max(0.1, (0.8 * (whole - moon.room)) / whole)})` }], { duration: 420, easing: SCOOT, fill: 'both' })
      said.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, delay: ROOM - 90, fill: 'both' })
    }
  }
  function touchDown({ ico, el, name }: Moon) {
    ico.classList.add('in')
    things.raise(name)
    el.style.display = 'none'
    ico.animate([{ transform: 'none' }, { transform: `translateY(2px) scale(1.12,.84)`, offset: 0.3 }, { transform: 'none' }], { duration: 260, easing: OUT })
  }
  /** Called back: the text closes up behind its icon. */
  function letGo({ ico, tails, room, said }: Moon) {
    ico.classList.remove('in')
    for (const tail of tails ?? []) tail.animate([{ transform: 'none' }, { transform: shift(room) }], { duration: 300, easing: OUT, fill: 'both' })
    if (said) said.style.opacity = ''
    said?.animate([{ transform: 'scaleX(.35)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: OUT, fill: 'both' })
  }

  // ---- playing
  let frame = 0, t0 = 0, first = 0, todo: { t: number; run: () => void }[] = [], ending = 0
  function tick(now: number) {
    t0 ||= now - first
    const t = now - t0
    while (todo.length && todo[0].t <= t) todo.shift()!.run()
    if (t > 0 && t <= BALL[2] + 20) ball(t)
    frame = todo.length || t < BALL[2] ? requestAnimationFrame(tick) : 0
    if (!frame) {
      globe.turn(0)
      rest()
    }
  }
  function rest() {
    cancelAnimationFrame(frame)
    clearTimeout(ending)
    frame = t0 = 0
    todo = []
    M.clear()
    things.raise()
    root.classList.remove('flying')
    for (const { ico } of M.list) { ico.classList.remove('in') }
    M.layer?.replaceChildren()
    M.list = []
    done()
  }
  function play(isAgain: boolean) {
    // How long ago the first frame was, now and when the ball starts to spin.
    const elapsed = isAgain || !M.list.length ? 0 : Number(M.list[0].runs[0].currentTime ?? 0)
    first = isAgain ? -CALL : Math.min(0, elapsed - START)
    root.classList.add('flying')
    things.sink(!isAgain)
    const back = M.still()
    M.build()          // measured again: the font may have come in since the first frame
    M.cut()
    if (isAgain) for (const { ico, said } of M.list) { ico.classList.add('in'); if (said) said.style.opacity = '0' }
    else M.close()
    plan(first, elapsed - first, isAgain)
    back()
    todo = flights.flatMap(({ moon, land, hit }, i) => [
      ...(isAgain ? [{ t: first + i * 14, run: () => letGo(moon) }] : []),
      { t: land - ROOM, run: () => { for (const el of [...(moon.tails ?? []), moon.said]) for (const a of el?.getAnimations() ?? []) a.cancel(); makeRoom(moon) } },
      { t: land - SNAP, run: () => { for (const box of [moon.el, moon.ico]) playIcon(box.querySelector('.i-icon')) } },
      { t: land, run: () => touchDown(moon) },
      // The leg takes 140 ms to give way, and falls slowly at first. Called again, it stands up before that.
      ...(hit ? [{ t: hit - (isAgain ? 350 : 190), run: () => void arrive() }] : []),
    ])
    // The pencil has no word up there: it comes last, by itself.
    todo.push({ t: landed + 110, run: () => things.raise() }, { t: landed + OWN, run: () => {} })
    todo.sort((a, b) => a.t - b.t)
    frame = requestAnimationFrame(tick)
  }

  /** Somebody wants the page: whatever is still up goes home at once. */
  function finish() {
    if (!frame) return
    cancelAnimationFrame(frame)
    // What was still coming in hurries.
    for (const a of document.getAnimations()) if (a.id === 'come' || (a as CSSAnimation).animationName?.startsWith('come-')) a.playbackRate = Math.max(1, (Number(a.effect!.getComputedTiming().endTime) - Number(a.currentTime ?? 0)) / 140)
    const back = M.still()
    const quick = { duration: 145, easing: OUT, fill: 'both' } as const
    for (const { moon } of flights) {
      for (const el of moon.tails ?? []) {
        const now = getComputedStyle(el).transform
        for (const a of el.getAnimations()) a.cancel()
        el.classList.remove('away')
        if (now !== 'none') el.animate([{ transform: now }, { transform: 'none' }], quick)
      }
      if (moon.ico.classList.contains('in')) continue
      moon.said?.animate([{ opacity: getComputedStyle(moon.said).opacity }, { opacity: 0 }], { ...quick, duration: 80 })
      const box = moon.ico.getBoundingClientRect(), now = getComputedStyle(moon.el).transform
      for (const a of moon.el.getAnimations()) a.cancel()
      moon.el.style.zIndex = '-1'
      moon.el.animate([{ transform: now }, { transform: `translate(${box.left + scrollX + box.width / 2 - moon.big / 2}px,${box.top + scrollY + box.height / 2 - moon.big / 2}px) scale(${box.width / moon.big})` }], quick)
    }
    back()
    settle()
    things.raise()
    globe.hurry()
    clearTimeout(ending)
    ending = window.setTimeout(rest, 150)
  }

  // Another width moves every word: the places they're flying to are no longer theirs.
  let width = innerWidth
  addEventListener('resize', () => { if (innerWidth !== width) finish(); width = innerWidth })

  // ---- the button calls them. Its eyes follow a mouse that comes near.
  if (!root.classList.contains('opening')) M.clear()
  const pupils = button.querySelectorAll<HTMLElement>('.snooze-button__pupil')
  let nap = 0
  function open(ms: number) {
    eye.lid('open')
    clearTimeout(nap)
    nap = window.setTimeout(() => {
      eye.lid('rest')
      for (const pupil of pupils) pupil.style.transform = 'translate(0%, 28.8%)'
    }, ms)
  }
  addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || calm.matches || frame) return
    const box = button.getBoundingClientRect()
    const away = Math.hypot(Math.max(box.left - event.clientX, 0, event.clientX - box.right), Math.max(box.top - event.clientY, 0, event.clientY - box.bottom))
    if (away > 120) return
    eye.look(event.clientX, event.clientY)
    open(700)
  }, { passive: true })
  button.addEventListener('pointerdown', () => { button.dataset.pressed = '' })
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, () => { delete button.dataset.pressed })

  return {
    play,
    finish,
    press() {
      open(calm.matches ? 1200 : 2600)
      if (calm.matches) return
      const box = document.querySelector('.globe-skin')!.getBoundingClientRect()
      eye.look(box.left + box.width / 2, box.top + box.height / 2)
      if (box.bottom > 0) again()
    },
  }
}
export default make
