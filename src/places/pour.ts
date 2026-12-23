// Somebody pressed the flask: it leaves the ball, flies over the list, the first drawer opens under it, the stickers
// fall out of its neck one by one, each where it belongs, and it goes back to its place on the ball.
// Nothing waits for it: the drawer is open and the page is anybody's from the first frame.
import { reveal } from '../glide'
import { draw } from './shapes.js'

/** A flask on the page, in the page's pixels: its foot, its height, and two of its directions [right, down, toward you]. */
export type Flask = { x: number; y: number; size: number; n: number[]; u: number[] }
type Ask = {
  /** A hand pressed. From the keyboard, or with less motion, the drawer is simply open. */
  hand: boolean
  seat: () => Flask
  leave: () => void
  back: () => void
  nod: () => void
}

const JUMP = 470, SWEEP = 540, HOME = 520  // ms: over there, along the drawer, and back
const PHONE = 600
const TIP = -112                           // degrees: how far it leans to pour
const ROW = 'die-cut'

const DEG = Math.PI / 180
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** From p to q, leaving with the speed a and arriving with b (both over the whole way). */
const curve = (p: number, a: number, q: number, b: number, k: number) => {
  const k2 = k * k, k3 = k2 * k
  return (2 * k3 - 3 * k2 + 1) * p + (k3 - 2 * k2 + k) * a + (3 * k2 - 2 * k3) * q + (k3 - k2) * b
}

let flying = false

export function pour({ hand, seat, leave, back, nod }: Ask) {
  const row = document.querySelector<HTMLElement>(`#row-${ROW}`), stage = row?.querySelector<HTMLElement>('.stage')
  if (!row || !stage || flying) return
  const was = row.dataset.state === 'open'
  const head = row.querySelector<HTMLElement>('.pull-tab__heading')!
  const stickers = [...stage.querySelectorAll<HTMLElement>('.die-cut')]
  const open = () => dispatchEvent(new CustomEvent('open-drawer', { detail: ROW }))

  if (!hand) {
    open()
    reveal(row)
    row.querySelector<HTMLElement>('.pull-tab__trigger')?.focus({ preventScroll: true })
    return
  }
  const top = head.getBoundingClientRect().bottom + scrollY
  reveal(row)
  if (was) {
    // It's already out there. They jump, so you see where they are.
    nod()
    stickers.forEach((el, i) => el.animate({ translate: ['0 0', '0 -16px', '0 0'] }, { duration: 320, delay: 120 + i * 35, easing: 'ease-out' }))
    return
  }

  flying = true
  const box = stage.getBoundingClientRect(), wide = box.width
  // Where each sticker lies once the drawer is open, from the drawer's own corner: it's laid out while it's closed.
  const spots = stickers.map((el) => {
    const at = el.getBoundingClientRect()
    return { el, x: at.left + at.width / 2 - box.left, y: at.top + at.height / 2 - box.top, done: false }
  }).sort((a, b) => b.x - a.x)
  for (const { el } of spots) el.style.visibility = 'hidden'

  const layer = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  layer.setAttribute('class', 'flask-away place')
  layer.setAttribute('aria-hidden', 'true')
  document.body.append(layer)

  const phone = innerWidth < PHONE
  const from = seat(), big = phone ? 68 : Math.min(150, Math.max(104, wide * 0.15)), left = box.left + scrollX
  // It holds itself by the middle: that's the point that flies.
  const middle = (f: Flask) => ({ x: f.x + f.n[0] * f.size * 0.45, y: f.y + f.n[1] * f.size * 0.45 })
  const lean = (f: Flask) => Math.atan2(f.n[0], -f.n[1]) / DEG
  const nose = big * 0.5 // from its middle to its mouth, once it leans
  // On a phone the flask passes between the row's words and its « code ». It can turn once it is in the drawer.
  const right = left + wide
  const turn = phone ? right - 150 : Math.min(left + spots[0].x + nose + 30, right - 24)
  const A = { x: turn, y: top + (phone ? 46 : 34) }
  const B = { x: left + spots.at(-1)!.x + nose - 26, y: A.y }
  const run = (B.x - A.x) / SWEEP // px a ms

  /** How hard it can leave upwards, or come back down, without passing the top of the window: a curve rises by about
      a seventh of its speed. */
  const above = (y: number, tall: number) => Math.max(0, y - scrollY - tall * 0.6) * 7

  leave()
  open()
  const t0 = performance.now()
  let ended = false
  function tick(now: number) {
    const t = now - t0
    let x, y, size, tilt, pitch
    const pour3 = 24 // how much of its foot we see over there
    if (t < JUMP) {
      // The ball can stay in the window while the page moves under it: it leaves from where the ball is now.
      const k = clamp(t / JUMP), a = middle(seat())
      if (phone) {
        // Stay beside the sentence until past the X link, then come inside the handle.
        y = curve(a.y, A.y - a.y, A.y, 120, k)
        const outside = mix(a.x, right - 36, smooth(clamp(k / 0.48)))
        x = mix(outside, A.x, smooth(clamp((y - top + 155) / 85)))
        size = mix(from.size, big, smooth(clamp((k - 0.5) * 2)))
      } else {
        x = curve(a.x, wide > 600 ? -0.1 * wide : -0.7 * wide, A.x, run * JUMP * 0.9, k)
        y = curve(a.y, -Math.min(430, above(a.y, from.size)), A.y, 120, k)
        size = curve(from.size, big * 0.9, big, 0, k)
      }
      tilt = mix(lean(from), TIP, smooth(clamp((k - 0.35) / 0.65)))
      pitch = mix(Math.asin(from.n[2]) / DEG, pour3, k)
    } else if (t < JUMP + SWEEP) {
      const k = (t - JUMP) / SWEEP
      x = mix(A.x, B.x, k)
      y = A.y + 7 * Math.sin(k * Math.PI * 5)
      size = big
      tilt = TIP + 9 * Math.sin(k * Math.PI * 5)
      pitch = pour3
    } else {
      const to = seat(), b = middle(to), k = clamp((t - JUMP - SWEEP) / HOME)
      // Along the drawer first, then up beside the text: not over what somebody may be reading.
      if (phone) {
        // Shrink into the right gutter. If the ball has scrolled away, vanish at the top.
        const visible = b.y - scrollY > to.size
        const home = visible ? b.y : scrollY
        y = curve(B.y, 0, home, 0, k)
        x = mix(B.x, turn, smooth(clamp(k / 0.2)))
        x = mix(x, right - 26, smooth(clamp((top - y - 70) / 90)))
        x = mix(x, b.x, smooth(clamp((k - 0.78) / 0.22)))
        size = mix(big, 24, smooth(clamp(k / 0.36)))
        size = mix(size, visible ? to.size : 0, smooth(clamp((k - 0.78) / 0.22)))
      } else {
        x = curve(B.x, 2.3 * (b.x - B.x), b.x, 0, k)
        y = curve(B.y, 60, b.y, Math.min(380, above(b.y, big * 0.8)), k)
        size = curve(big, 0, to.size, -0.4 * big, k)
      }
      tilt = mix(TIP, lean(to) + 360, smooth(clamp(k / 0.9)))
      pitch = mix(pour3, Math.asin(to.n[2]) / DEG, k)
      if (k === 1) { end(); return }
    }
    if (phone) y = Math.max(y, scrollY + size + 2)
    // The page may still be on its way back up to the drawer.
    else if (t < JUMP) y = Math.max(y, scrollY + size * 0.75)
    show(x, y, size, tilt, pitch, t)
    // Each one falls when the mouth has come over its place.
    const mouth = { x: x + Math.sin(tilt * DEG) * nose, y: y - Math.cos(tilt * DEG) * nose }
    for (const spot of spots) if (!spot.done && t > JUMP * 0.9 && mouth.x < left + spot.x + 44) fall(spot, mouth)
    requestAnimationFrame(tick)
  }
  function show(x: number, y: number, size: number, tilt: number, pitch: number, t: number) {
    const s = Math.sin(tilt * DEG), c = Math.cos(tilt * DEG), p = Math.sin(pitch * DEG), q = Math.cos(pitch * DEG)
    const n = [s * q, -c * q, p], u = [c, s, 0], v = [-s * p, c * p, q]
    const out = clamp(t / 90) * (t < JUMP + SWEEP ? 1 : 1 - clamp((t - JUMP - SWEEP) / 300))
    const paths = draw('experiments', { o: [x - n[0] * size * 0.45, y - n[1] * size * 0.45, 0], u, v, n, k: size }, out)
    while (layer.childNodes.length < paths.length) layer.append(document.createElementNS(layer.namespaceURI!, 'path'))
    layer.childNodes.forEach((node, i) => {
      const { c: name, d } = paths[i] ?? { c: '', d: '' }
      ;(node as SVGPathElement).setAttribute('class', name)
      ;(node as SVGPathElement).setAttribute('d', d)
    })
  }
  function fall(spot: (typeof spots)[number], mouth: { x: number; y: number }) {
    spot.done = true
    const dx = mouth.x - left - spot.x, dy = mouth.y - top - spot.y, frames = []
    for (let i = 0; i <= 16; i++) {
      const k = i / 16, down = k < 0.72 ? (k / 0.72) ** 2 : 1 - 0.09 * Math.sin((k - 0.72) / 0.28 * Math.PI)
      const over = 1 - (1 - k) ** 2, grow = Math.min(1, 0.16 + 1.1 * k ** 0.8)
      frames.push({ translate: `${(dx * (1 - over)).toFixed(1)}px ${(dy * (1 - down)).toFixed(1)}px`, scale: grow.toFixed(3), rotate: `${(-130 * (1 - over)).toFixed(1)}deg` })
    }
    spot.el.style.visibility = ''
    spot.el.animate(frames, { duration: 400 })
  }
  function end() {
    if (ended) return
    ended = true
    flying = false
    layer.remove()
    for (const { el } of spots) el.style.visibility = ''
    back()
  }
  requestAnimationFrame(tick)
  // Out of sight no frame comes: whatever happens, everything is in its place in the end.
  setTimeout(end, JUMP + SWEEP + HOME + 1500)
}
