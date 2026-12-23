// What stands on the globe answers: pointed at, in the sentence or on the ball, one of them grows and does its
// small gesture, the others sink into the ball, and its name says where it leads. From the sentence the ball also
// turns to show it. Under the hand it never does: what somebody is about to press doesn't move away.
import { axes, ball as sphere } from '../globe/globe.js'
import type { mount } from '../globe/globe.js'
import { PLACES, spot, stand } from './ground.js'
import { pour, type Flask } from './pour'
import { glide } from '../glide'
import { playIcon } from '../icons/alive'
import { ENTER, HAND, LAND, advance, frames, jump, spring, type Spring } from '../motion'

type Globe = ReturnType<typeof mount>
type Name = 'experiments' | 'blog' | 'github' | 'x'
type Thing = {
  name: Name; place: (typeof PLACES)[number]; link: HTMLAnchorElement; group: SVGGElement; slot: SVGPathElement
  /** How much of it stands, and how far its small gesture is. */
  grown: Spring; act: Spring; out: boolean; at?: string; now?: ReturnType<typeof stand>
}

const BIG = 1.2, SUNK = 0.46       // pointed at, and stepping back
const NEAR = 70                     // ms on a word before the ball turns: crossing the sentence isn't pointing
const LINGER = 450                  // and how long it stays, so the hand has time to come over
const { HOME } = sphere
const SVG = 'http://www.w3.org/2000/svg'

export function places(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('.globe-figure')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const make = <K extends 'g' | 'path'>(kind: K, name: string) => { const el = document.createElementNS(SVG, kind); el.setAttribute('class', name); return el }
  const things: Thing[] = [...root.querySelectorAll<HTMLAnchorElement>('.places a')].map((link) => {
    const name = link.dataset.to as Name
    return { name, link, place: PLACES.find((p) => p.name === name)!, group: svg.querySelector<SVGGElement>(`[data-place="${name}"]`)!, slot: make('path', 'place-slot'), grown: spring(1, 0.002), act: spring(0, 0.003), out: false }
  })
  const get = (name: string) => things.find((t) => t.name === name)

  // Behind everything, behind the ball, on it but behind the ring, in front: as for the tower.
  const ball = svg.querySelector('.globe-ball')!
  const layers = [0, 1, 2, 3].map(() => make('g', 'place-layer'))
  svg.querySelector('.iso-halo')!.after(layers[0])
  ball.before(layers[1])
  ball.after(layers[2])
  svg.append(layers[3])
  ball.append(...things.map((t) => t.slot))

  let globe: Globe
  let see = axes(0, 0)
  let order = ''
  let turned = -Infinity
  let pointed: Name | null = null, pressed: Name | null = null, tower = false

  const wrote = new WeakMap<Element, Record<string, string>>()
  function set(el: Element, name: string, value: string) {
    let was = wrote.get(el)
    if (!was) wrote.set(el, (was = {}))
    if (was[name] !== value) el.setAttribute(name, (was[name] = value))
  }
  function paint() {
    for (const t of things) {
      const now = (t.now = stand(t.place, see, Math.max(0, t.grown.x), t.act.x))
      while (t.group.childNodes.length < now.paths.length) t.group.append(make('path', ''))
      t.group.childNodes.forEach((node, i) => {
        const path = node as SVGPathElement, { c, d, m } = now.paths[i] ?? { c: '', d: '' }
        set(path, 'class', c)
        set(path, 'd', d)
        set(path, 'transform', m ? `matrix(${m.join(' ')})` : '')
      })
      const empty = t.out && now.n[2] > 0.05
      t.slot.toggleAttribute('data-on', empty)
      if (empty) t.slot.setAttribute('d', now.slot)
      const { mid, end, dir } = spot(now), at = [...mid, ...end].map((v) => v.toFixed(1)).concat(dir.map((v) => v.toFixed(3)))
      if (at.join() !== t.at) {
        t.at = at.join()
        at.forEach((v, i) => t.link.style.setProperty(['--x', '--y', '--ex', '--ey', '--dx', '--dy'][i], v))
      }
    }
    const sorted = [...things].sort((a, b) => a.now!.n[2] - b.now!.n[2]), next = sorted.map((t) => t.name + t.now!.layer).join()
    if (next === order) return
    order = next
    for (const t of sorted) layers[t.now!.layer].append(t.group)
  }

  const goal = (t: Thing) => t.out ? 0 : pressed === t.name ? BIG * 0.86 : pointed === t.name ? BIG : pointed || tower ? SUNK : 1
  /** A thing that comes up lands in its place, like the loose piece of an icon. What sinks is quicker, and never bounces. */
  const loop = frames((dt) => {
    let moving = false
    for (const t of things) {
      t.grown.to = goal(t)
      t.act.to = +(pointed === t.name && !t.out)
      const rises = advance(t.grown, dt, t.grown.to < 1 ? HAND : LAND), acts = advance(t.act, dt, LAND)
      moving ||= rises || acts
    }
    // While the ball turns, it's the ball that paints them: once a frame is enough.
    if (!moving || performance.now() - turned > 24) paint()
    return moving
  })
  function go() {
    if (calm.matches) {
      // The same page, still: the name says it, nothing grows.
      for (const t of things) { jump(t.grown, t.out ? 0 : 1); jump(t.act, 0) }
      paint()
    } else loop.run()
  }

  // ---- pointing
  let soon = 0
  function point(name: Name | null, turn = false) {
    clearTimeout(soon)
    // The ball goes home a little after the hand has left it for good.
    // On the ball it stops where it is, unless the thing is under the ring there.
    if (!name) globe.face(null)
    else if (!calm.matches) {
      const { place, now } = get(name)!
      if (turn || now!.free < 0.95) globe.face(place.show)
      else if (globe.place()[0] !== HOME) globe.face(globe.place())
    }
    if (name === pointed) return
    pointed = name
    root.toggleAttribute('data-pointed', !!name)
    for (const t of things) t.link.toggleAttribute('data-on', t.name === name)
    go()
  }
  const later = (ms: number, name: Name | null = null, turn = false) => { clearTimeout(soon); soon = window.setTimeout(point, ms, name, turn) }
  const busy = () => document.documentElement.matches('.opening, .flying')

  for (const word of document.querySelectorAll<HTMLElement>('.lead a[data-icon]')) {
    const name = word.dataset.icon as Name
    if (!get(name)) continue
    word.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse' && !busy()) later(NEAR, name, true) })
    word.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') later(LINGER) })
    word.addEventListener('focus', () => { if (word.matches(':focus-visible') && !busy()) point(name, true) })
    word.addEventListener('blur', () => later(0))
  }
  // Over the globe, whatever somebody came to see waits for them.
  root.addEventListener('pointerenter', () => { if (pointed) clearTimeout(soon) })
  root.addEventListener('pointerleave', () => { if (pointed) later(LINGER / 2) })

  let start: { id: number; clientX: number; clientY: number; button: number } | null = null
  let dragged = false
  for (const { link, name } of things) {
    // A ball that was thrown brings its things under a mouse that doesn't move: that isn't pointing, and nothing brakes it.
    const comes = (event: PointerEvent) => event.pointerType === 'mouse' && !event.buttons && !start && !busy() && !globe.spins()
    link.addEventListener('pointerenter', (event) => { if (comes(event)) later(pointed ? 40 : 0, name) })
    link.addEventListener('pointermove', (event) => { if (!pointed && (event.movementX || event.movementY) && comes(event)) point(name) })
    link.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse' && !start) later(LINGER / 2) })
    link.addEventListener('focus', () => { if (link.matches(':focus-visible') && !busy()) point(name, true) })
    link.addEventListener('blur', () => later(0))
    link.addEventListener('pointerdown', (event) => {
      if (event.button || !event.isPrimary) return
      dragged = false
      start = { id: event.pointerId, clientX: event.clientX, clientY: event.clientY, button: 0 }
      pressed = name
      if (event.pointerType !== 'mouse') point(name)
      go()
    })
    // A hand that came down on the thing and moves on wants the ball.
    link.addEventListener('pointermove', (event) => {
      if (event.pointerId !== start?.id) return
      const dx = Math.abs(event.clientX - start.clientX), dy = Math.abs(event.clientY - start.clientY)
      if (event.pointerType === 'mouse' ? Math.hypot(dx, dy) < 4 : dx < 5 || dx < dy) return
      const from = start
      dragged = true
      up()
      point(null)
      globe.take(event, from)
    })
    link.addEventListener('pointerup', (event) => { up(); if (event.pointerType !== 'mouse') later(900) })
    link.addEventListener('pointercancel', () => { up(); later(200) })
    link.addEventListener('dragstart', (event) => event.preventDefault())
    link.addEventListener('click', (event) => { if (dragged && event.detail) { event.preventDefault(); event.stopImmediatePropagation() } }, { capture: true })
  }
  addEventListener('pointerup', up)
  function up() {
    if (!start) return
    start = pressed = null
    go()
  }

  // ---- pressing
  const flask = get('experiments')!
  /** Where the flask is on the window, for the one that leaves and comes back. */
  const seat = (): Flask => {
    const now = stand(flask.place, see, 1), box = svg.getBoundingClientRect(), k = box.width / 600
    return { x: box.left + scrollX + now.basis.o[0] * k, y: box.top + scrollY + now.basis.o[1] * k, size: flask.place.tall * k, n: now.n, u: now.basis.u }
  }
  let answer = 0
  function press(name: Name, event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (name === 'experiments') {
      event.preventDefault()
      const hand = !!event.detail && !calm.matches
      pour({
        hand, seat,
        leave() { flask.out = true; flask.link.toggleAttribute('data-out', true); jump(flask.grown, 0); point(null); go() },
        back() { flask.out = false; flask.link.removeAttribute('data-out'); flask.grown.x = 0.86; flask.grown.v = -3; go() },
        nod() { flask.act.v = 14; flask.grown.v = 5; go() },
      })
    } else if (name === 'blog') {
      const blog = document.querySelector<HTMLElement>('#blog')
      const post = blog?.querySelector<HTMLAnchorElement>('.posts a')
      if (!blog || !post) return
      event.preventDefault()
      const top = blog.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(blog).scrollMarginTop)
      glide(Math.min(top, document.documentElement.scrollHeight - innerHeight), () => {
        post.focus({ preventScroll: true })
        clearTimeout(answer)
        // It answers as if the hand were already on it.
        post.setAttribute('data-here', '')
        playIcon(post.querySelector('.i-icon'))
        answer = window.setTimeout(() => post.removeAttribute('data-here'), ENTER)
      }, !event.detail)
    }
  }
  for (const t of things) for (const el of [t.link, document.querySelector<HTMLElement>(`.lead a[data-icon="${t.name}"]`)]) el?.addEventListener('click', (event) => press(t.name, event as MouseEvent))

  return {
    /** For the globe, on its way: what it says after each drawing, and when the tower is asked for. */
    drawn(facing: number, tip: number) { see = axes(facing, tip); turned = performance.now(); paint() },
    tower(is: boolean) { tower = is; root.toggleAttribute('data-tower', is); if (is) { clearTimeout(soon); if (pointed) { pointed = null; root.removeAttribute('data-pointed'); for (const t of things) t.link.removeAttribute('data-on') } } go() },
    on(it: Globe) { globe = it; root.toggleAttribute('data-ready', true) },
    /** For the opening: all of them go into the ball, at once or not, then one comes up. Without a name, all the rest. */
    sink(now = false) { root.toggleAttribute('data-arriving', true); for (const t of things) { t.out = true; t.link.toggleAttribute('data-out', true); if (now) jump(t.grown, 0) } if (now) paint(); else go() },
    raise(name?: string) { if (!name) root.removeAttribute('data-arriving'); for (const t of things) if (t.out && (!name || t.name === name)) { t.out = false; t.link.removeAttribute('data-out') } go() },
  }
}
