// Where the four things stand on the ball, and what the page draws of them. No DOM here: the page's
// first picture is made at build time from the same lines.
import { ball, axes } from '../globe/globe.js'
import { draw, slot } from './shapes.js'

const DEG = Math.PI / 180
const { X, Y, R, HOME, ring } = ball

/** In the order of the page. `at`: longitude and latitude. `tall`: in the drawing's units, the ball's
    radius is 200. `turn`: which side it shows, in degrees. `flip`: its long arm goes to the left. `show`: how the ball turns when the word is pointed at.
    `foot`: how wide its place is. `mid`: the middle of it, for the hand.
    `top`: how far its name is, at rest and when it's pointed at, clear of its corners. */
export const PLACES = [
  { name: 'experiments', at: [-42, 70], tall: 128, turn: 0, show: [24, -6], foot: 0.33, mid: 0.5, top: [1.16, 1.28] },
  { name: 'blog', at: [62, 26], tall: 124, turn: 0, show: [14, 22], foot: 0.12, mid: 0.55, top: [1.14, 1.16] },
  { name: 'github', at: [-74, 41], tall: 118, turn: 0, flip: true, show: [-12, 18], foot: 0.3, mid: 0.55, top: [1.3, 1.5] },
  { name: 'x', at: [-62, 12], tall: 112, turn: -24, show: [-4, 14], foot: 0.14, mid: 0.55, top: [1.24, 1.36] },
].map(place => {
  const [lon, lat] = place.at.map(a => a * DEG), turn = { ...place, show: place.show.map(a => a * DEG) }
  turn.up = { up: Math.sin(lat), east: Math.cos(lat) * Math.sin(lon), zero: Math.cos(lat) * Math.cos(lon) }
  const see = axes(HOME, 0), n = [0, 1, 2].map(i => see(turn.up, i))
  // The side it shows: across the eye when france is in front. Kept in the ball's own axes, so it turns with it.
  const flat = Math.hypot(n[0], n[1]), across = [-n[1] / flat, n[0] / flat, 0], c = Math.cos(place.turn * DEG), s = Math.sin(place.turn * DEG)
  const near = [n[1] * across[2] - n[2] * across[1], n[2] * across[0] - n[0] * across[2], n[0] * across[1] - n[1] * across[0]]
  const u = across.map((w, i) => (w * c + near[i] * s) * (place.flip ? -1 : 1))
  const back = p => [{ up: 1, east: 0, zero: 0 }, { up: 0, east: 1, zero: 0 }, { up: 0, east: 0, zero: 1 }].map(e => [0, 1, 2].reduce((sum, i) => sum + see(e, i) * p[i], 0))
  const [up, east, zero] = back(u)
  turn.side = { up, east, zero }
  return turn
})

/** How something stands on a ball that shows `facing` and `tip`. `grown`: 0 in the ball, 1 at rest, more when it's
    pointed at. `layer`: 0 behind everything, 1 behind the ball, 2 on it but behind the ring, 3 in front. */
export function stand(place, see, grown = 1, act = 0) {
  const n = [0, 1, 2].map(i => see(place.up, i)), u = [0, 1, 2].map(i => see(place.side, i))
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]].map(w => place.flip ? -w : w)
  // Near the ring there's no room: it ducks and stands up on the other side, like the tower.
  const side = ring[0] * n[0] + ring[1] * n[1] + ring[2] * n[2], free = Math.min(1, Math.max(0, (Math.abs(side) - 0.09) / 0.11))
  const size = grown * (0.06 + 0.94 * free * free * (3 - 2 * free)), k = place.tall * Math.max(0, size)
  const basis = { o: [X + n[0] * R, Y + n[1] * R, n[2] * R], u, v, n, k }
  const reach = h => [0, 1].map(i => basis.o[i] + n[i] * k * h)
  return {
    n, basis, size, free,
    layer: n[2] > 0 ? side > 0 ? 3 : 2 : side > 0 ? 1 : 0,
    paths: size > 0.03 ? draw(place.name, basis, act) : [],
    slot: slot({ ...basis, k: place.tall }, place.foot),
    mid: reach(place.mid), end: reach(place.top[0] + (place.top[1] - place.top[0]) * Math.min(1, Math.max(0, act))),
  }
}

const path = ({ c, d, m }) => `<path class="${c}" d="${d}"${m ? ` transform="matrix(${m.join(' ')})"` : ''}/>`
/** The globe of globe.svg.html with everything standing on it, France in front. */
export function dressed(svg, names) {
  const see = axes(HOME, 0), list = PLACES.filter(p => names.includes(p.name)).map(p => [p, stand(p, see)])
  const at = [...list].sort(([, a], [, b]) => a.n[2] - b.n[2]).map(([p, s]) => `<g class="place" data-place="${p.name}">${s.paths.map(path).join('')}</g>`).join('')
  return svg.replace('</svg>', at + '</svg>')
}
/** Where the links are, France in front. */
export const spots = () => Object.fromEntries(PLACES.map(p => [p.name, spot(stand(p, axes(HOME, 0)))]))
/** Higher than this, a name would leave the window. */
const HIGH = -74
/** The link lies on the thing. Gone round the back, it waits on the edge of the ball: a topic is never out of reach. */
export function spot({ n, mid, end }) {
  const far = Math.hypot(n[0], n[1]) || 1e-6, dir = [n[0] / far, n[1] / far]
  const away = ([x, y]) => Math.hypot(x - X, y - Y), behind = Math.min(1, Math.max(0, -n[2] * 5))
  const push = (p, least) => { const add = Math.max(0, least - away(p)) * behind; return [p[0] + dir[0] * add, p[1] + dir[1] * add] }
  // Its name is always on the page, outside the brass ring, even when the thing sinks or lies in the middle of the ball.
  const out = Math.max(away(end), R * 1.23)
  return { mid: push(mid, R * 1.12), end: [X + dir[0] * out, Math.max(HIGH, Y + dir[1] * out)], dir }
}
