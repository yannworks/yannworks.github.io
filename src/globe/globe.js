// A desk globe whose ball turns under a hand and finds France again.
//
//   import { mount } from './globe.js'
//   const stop = mount(element)   element holds globe.svg.html
//   stop.home()                   France comes back, from wherever the ball is
//   stop.wake(push)               a ball that waits on its far side starts turning home, `push` radians a second
//   stop.hurry()                  home in under 200 ms, for someone who doesn't want the show
//   stop.tower(up)                an eiffel tower: France comes round to the top of the ball, then it rises there, floor by
//                                 floor, and stays until tower(false). Pointing at France on the ball does the same
//   stop.turn(angle, speed)  an opening holds the ball `angle` radians from home, drawn now. `speed` (radians a second)
//                            is what it keeps when home(), hurry() or a hand takes over
//   stop.face([facing, tip])      the ball turns there and stays, until face(null)
//   stop.take(event, start)       a hand that came down on something above the ball takes the ball after all
//   stop.place()                  [facing, tip], in radians
//   stop.spins()                  a hand holds it, or threw it and it still turns
//   mount(element, { drawn, tower })   called after each drawing of the ball, and when the tower is asked for or let go
//   stop()                        everything is let go
//
// Coastlines: Natural Earth, public domain. The numbers in DATA and the drawing in globe.svg.html
// are generated: the still parts were drawn with the anatomy skill.

// Vectors are [right, down, toward you]. The land is one bit for each point of the lattice.
const DATA = {
  size: 600,
  centre: [298,237.38],
  radius: 200,
  home: 2.6,
  start: 152,
  push: 3,
  axis: [0.3682,-0.8115,0.4537],
  front: [-0.1875,0.4132,0.8912],
  east: [0.9106,0.4132,0],
  along: [0.9106,0.4132],
  ring: [-0.3746,0.3171,0.8713],
  step: 2.9,
  dot: 2.95,
  france: [
    [944,4288,1,-14,-4,-28,-15,-73,-10,-18,-17,15,-22,34,-8,30,16,25,23,20,22,15,10,1],
    [775,4793,-18,-32,-27,-29,-101,-84,-17,-18,13,-2,25,6,23,-3,14,-24,53,-196,-4,-31,-28,-24,-55,-28,-43,
    -13,-46,3,-125,27,-45,2,-40,-15,-114,-73,-40,-16,-46,2,-251,50,-36,16,-10,29,25,256,-7,32,-29,26,-283,
    168,-17,18,29,8,236,14,34,11,1,25,-16,37,0,23,34,5,128,-13,46,3,38,18,142,113,37,15,42,-6,471,-179,31,
    -21,1,-30],
  ],
  land: ''
    + 'AAAGAD4AAHoAAUgcgAOA3QPwP/x/B+7///5PJvz///P/yID////H/WcAsP//vwD45wFI//8/BgD++wD2////CAD8/wMA////HwAA/P8EAP7//3'
    + '8AAMD/HwDA5/7/PwAAgP8PADA89v//AAAA+P8AAA76/f8vAgAA4P8BAPDB////NAAAAPwfAAB8wP//fwAAAAD4PwAA+P////8DAAAAgB8CAMD/'
    + '//3/fwAAAAAABwAA4P/fi/9/AAAAAAAMAADA/39//P4AAAAAAMANAQD4/+8HzwcAAAAAAOABAAD//3fA4CEAAAAAAAADAAD//z+AgQcAAAAAAA'
    + 'DkAwD8//8AAgQAAAAAAACAPwDA//8HIBAQAAAAAAAA/AcAhP8/AEAxAAAAAAAAwP8AAOD/AQCYAwAAAAAAAP4fAAD/BwAAWQQAAAAAAMD/HwDg'
    + 'fwAAIAAPAAAAAAD+/wEA/gMAAARwAAAAAADg/wcA8B8AAAAAAAAAAACA/w8A4D8AAAAwAQAAAAAA/w8A4D8DAAA8AQAAAAAA/wMA+GcAAIB/AA'
    + 'AAAADgfwAAfwQAAP4PAAAAAIB/AAD8CAAA/h8AAAAAAH8AAPwAAAD/DwAAAADwBwCABwAA8H8AAAAAgA8AAAYAAOB8AAAAAOABAAAAAAAABwAA'
    + 'AAAHAAAAAAAAAAQAAMABAAAAAABAAAAAAAYAAAAAAAAQAACAAQAAAAAAAAAAAAYAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
    + 'AAAAAAAAAAAAAAAAAAnP8AgAH//wf08P8/fvj/4/v//f/+/w==',
}

const TAU = 2 * Math.PI, DEG = Math.PI / 180
const [X, Y] = DATA.centre, R = DATA.radius
const HOME = DATA.home * DEG, START = DATA.start * DEG
/** What src/places needs to stand something on the ball. */
export const ball = { X, Y, R, HOME, size: DATA.size, ring: DATA.ring }

// The ball, in radians and seconds.
let PULL = 11          // how hard the heavy side comes home
let DRAG = 4.4         // and how much the axle holds it back: it passes home once, by a little
let UPRIGHT = 80       // a tipped ball stands up again
let STEADY = 13        // without rocking
const FRICTION = 0.75  // a thrown ball loses its speed
const RUB = 0.25       // and doesn't crawl for ever
const TOP = 14         // no throw is faster
const PATIENCE = 1.4   // still and alone this long, it goes home
const SWELL = 0.7      // the pull home grows over this long, so nobody sees it start
const TIP = 34 * DEG   // the bearing gives this much, less and less
const GRIP = 0.045     // a hand stops a turning ball by rubbing, in about three times this

// The tower: the ball turns France up to the skyline, or it would be seen from above.
const SHOW = [HOME + 38 * DEG, 24 * DEG]   // facing and tip while it stands
const TALL = 164                           // in the drawing's units: the ball's radius is 200
const RISE = 0.62, FALL = 0.2              // seconds

const onBall = (lon, lat) => ({ up: Math.sin(lat), east: Math.cos(lat) * Math.sin(lon), zero: Math.cos(lat) * Math.cos(lon) })

// ---- the dots. An even lattice, row by row from the north, and one bit for each point: is it land?
const dots = []
{
  const bits = atob(DATA.land)
  let n = 0
  for (let row = 0; row < 180 / DATA.step; row++) {
    const lat = 90 - (row + 0.5) * DATA.step, count = Math.max(1, Math.round(360 * Math.cos(lat * DEG) / DATA.step))
    for (let i = 0; i < count; i++, n++) {
      if (bits.charCodeAt(n >> 3) >> (n & 7) & 1) dots.push(onBall(((i + (row % 2) / 2) / count * 360 - 180) * DEG, lat * DEG))
    }
  }
}
const coast = DATA.france.map(ring => {
  const points = []
  for (let i = 0, lon = 0, lat = 0; i < ring.length; i += 2) {
    lon += ring[i]; lat += ring[i + 1]
    points.push(onBall(lon / 100 * DEG, lat / 100 * DEG))
  }
  return points
})

const tenth = v => Math.round(v * 10) / 10

/** The part of the ball in sight that lies past `k` toward `u`: a round shadow, cut by the ball's edge. */
export function cap(u, k) {
  const flat = Math.hypot(u[0], u[1]), wide = Math.sqrt(1 - k * k)
  const near = [-u[0] * u[2] / flat, -u[1] * u[2] / flat, flat], side = [-u[1] / flat, u[0] / flat, 0]
  const hidden = -k * u[2] / (wide * flat)
  if (hidden >= 1) return u[2] > 0 ? `M${X - R} ${Y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0` : ''
  const reach = Math.acos(Math.max(-1, hidden)), points = []
  for (let i = 0; i <= 48; i++) {
    const a = reach * (i / 24 - 1)
    points.push([0, 1].map(n => u[n] * k + wide * (near[n] * Math.cos(a) + side[n] * Math.sin(a))))
  }
  if (hidden > -1) {
    const middle = Math.atan2(u[1], u[0]), open = Math.acos(k / flat)
    for (let i = 0; i <= 48; i++) points.push([Math.cos(middle + open * (1 - i / 24)), Math.sin(middle + open * (1 - i / 24))])
  }
  return 'M' + points.map(([x, y]) => tenth(X + x * R) + ' ' + tenth(Y + y * R)).join('L') + 'Z'
}

/** Screen directions of the earth's own axes, once turned: through the north, through longitude 0, through 90° east. */
export function axes(facing, tip) {
  const E = DATA.east, lean = Math.sin(tip), stand = Math.cos(tip), cos = Math.cos(facing), sin = Math.sin(facing)
  const A = DATA.axis.map((v, i) => v * stand - DATA.front[i] * lean), F = DATA.front.map((v, i) => v * stand + DATA.axis[i] * lean)
  const zero = F.map((v, i) => v * cos - E[i] * sin), east = F.map((v, i) => v * sin + E[i] * cos)
  return (p, i) => A[i] * p.up + zero[i] * p.zero + east[i] * p.east
}

/** What the screen sees with this longitude turned toward it and the north tipped away by `tip` (radians). */
export function picture(facing, sun, tip = 0) {
  const see = axes(facing, tip)
  let land = ''
  for (const p of dots) {
    const z = see(p, 2)
    if (z < 0.12) continue
    // A round mark on a ball is an ellipse, flatter toward the edge. It's one arc that starts at its
    // highest point, goes all the way round and stops a hair to the right.
    const x = see(p, 0), y = see(p, 1), a = Math.atan2(y, x), long = DATA.dot, short = Math.max(0.6, long * z)
    const s = Math.sin(a), c = Math.cos(a), high = Math.hypot(short * s, long * c)
    land += `M${tenth(X + x * R + (long * long - short * short) * s * c / high)} ${tenth(Y + y * R - high)}a${tenth(short)} ${long} ${Math.round(a / DEG)} 1 0 .02 0z`
  }
  let france = ''
  for (const ring of coast) {
    const points = ring.map(p => [see(p, 0), see(p, 1), see(p, 2)])
    if (points.every(p => p[2] < 0)) continue
    france += 'M' + points.map(([x, y, z]) => {
      const k = z < 0 ? R / Math.hypot(x, y) : R  // what has gone round the edge waits on the edge
      return tenth(X + x * k) + ' ' + tenth(Y + y * k)
    }).join('L') + 'Z'
  }
  const away = sun && [0, 1, 2].map(i => -see(sun, i))
  return { land, france, dusk: away ? cap(away, 0) : '', night: away ? cap(away, Math.sin(9 * DEG)) : '' }
}

const PARIS = onBall(2.4 * DEG, 46.6 * DEG)
/** The tower's floors: how high each one starts, as a share of the whole, and when it rises, as a share of the time. */
const FLOORS = [[0, 0, 0.4], [0.2, 0.22, 0.6], [0.4, 0.42, 0.88], [0.88, 0.8, 1], [1]]
/** Up a little too far, then back. */
const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.6 * (t - 1) ** 3 + 1.6 * (t - 1) ** 2

/** The tower on France, `risen` from 0 to 1: its faces, far to near, and its place among the ball and the ring
    (0 behind everything, 1 behind the ball, 2 on the ball but behind the ring, 3 in front). */
export function tower(facing, tip, risen) {
  const see = axes(facing, tip), three = p => [0, 1, 2].map(i => see(p, i))
  const n = three(PARIS), lon = 2.4 * DEG, lat = 46.6 * DEG, turn = 24 * DEG
  const e = three({ up: 0, east: Math.cos(lon), zero: -Math.sin(lon) })
  const o = three({ up: Math.cos(lat), east: -Math.sin(lat) * Math.sin(lon), zero: -Math.sin(lat) * Math.cos(lon) })
  const u = e.map((v, i) => v * Math.cos(turn) + o[i] * Math.sin(turn)), v = o.map((w, i) => w * Math.cos(turn) - e[i] * Math.sin(turn))
  // The ring is a plane through the centre. Near it there's no room for a tower: it ducks, and stands up on the other side.
  const side = DATA.ring[0] * n[0] + DATA.ring[1] * n[1] + DATA.ring[2] * n[2], room = Math.min(1, Math.max(0, (Math.abs(side) - 0.09) / 0.11))
  const duck = 0.06 + 0.94 * room * room * (3 - 2 * room)
  const grown = FLOORS.slice(0, 4).map(([, from, to]) => spring((risen - from) / (to - from)))
  // Each stage of the tower grows in its own time. Project a level once
  // and share its corners between the masonry, ironwork and decks.
  const height = h => {
    let z = Math.min(0, h)
    for (let i = 0; i < 4 && h > FLOORS[i][0]; i++) z += (Math.min(h, FLOORS[i + 1][0]) - FLOORS[i][0]) * grown[i]
    return duck * TALL * z
  }
  const broad = TALL * (0.35 + 0.65 * spring(risen / 0.3)) * (0.4 + 0.6 * duck)
  const at = (x, y, h) => {
    const k = R + height(h)
    return [n[0]*k + (u[0]*x + v[0]*y)*broad, n[1]*k + (u[1]*x + v[1]*y)*broad, n[2]*k + (u[2]*x + v[2]*y)*broad]
  }
  const faces = []
  const flat = (points, close = 'Z') => 'M' + points.map(([x, y]) => tenth(X + x) + ' ' + tenth(Y + y)).join('L') + close
  const push = (tone, d) => {
    const last = faces[faces.length - 1]
    if (last && last[0] === tone) last[1] += d
    else faces.push([tone, d])
  }
  const line = (tone, ...points) => push(tone, flat(points, ''))
  const mix = (p, q, t) => [p[0] + (q[0]-p[0])*t, p[1] + (q[1]-p[1])*t]
  const square = [[-1,-1], [1,-1], [1,1], [-1,1]]
  const depth = ([x,y]) => x*u[2] + y*v[2]
  const corners = [...square].sort((a,b) => depth(a) - depth(b))
  const rim = (h, w, x = 0, y = 0) => square.map(([a,b]) => at(x+a*w, y+b*w, h))

  // Faces wind outwards. A negative projected area faces the eye in the
  // drawing's downward y axis. Shading follows the slope of each panel.
  function shade(a,b,c) {
    const x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2]
    const i = c[0]-a[0], j = c[1]-a[1], k = c[2]-a[2]
    const nz = y*i-x*j
    if (nz <= 0.001) return
    const nx = z*j-y*k, ny = x*k-z*i
    const light = (-0.72*nx - 0.5*ny + 0.48*nz) / Math.sqrt(nx*nx + ny*ny + nz*nz)
    return light > 0.62 ? 'top' : light > 0.12 ? 'lit' : light > -0.35 ? 'side' : 'dark'
  }
  function deck(low, high, width, { x = 0, y = 0, roof = width, stone = false, windows = 0 } = {}) {
    const a = rim(low,width,x,y), b = rim(high,roof,x,y)
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4, tone = shade(a[i],a[j],b[i])
      if (!tone) continue
      push(stone ? 'stone' : tone, flat([a[i],a[j],b[j],b[i]]))
      if (windows && duck > 0.6 && Math.abs(height(high)-height(low)) > 2) {
        const count = Math.min(windows, Math.floor(Math.hypot(a[i][0]-a[j][0],a[i][1]-a[j][1])/4))
        for (let t = 0; t < count; t++) {
          const left = (t+0.17)/count, right = (t+0.83)/count
          line('window',mix(mix(a[i],a[j],left),mix(b[i],b[j],left),0.5),
            mix(mix(a[i],a[j],right),mix(b[i],b[j],right),0.5))
        }
      }
    }
    const lid = n[2] > 0 ? b : a.reverse()
    const tone = shade(lid[0],lid[1],lid[3])
    if (tone) push(stone ? 'coping' : tone, flat(lid))
  }

  // Cut two triangular openings per bay. The uninterrupted strips down
  // the edges are the uprights. A diagonal of iron joins them across each bay.
  function frame(rows) {
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4
      for (let r = 1; r < rows.length; r++) {
        const a = rows[r-1][i], b = rows[r-1][j], c = rows[r][j], d = rows[r][i]
        const tone = shade(a,b,d)
        if (!tone) continue
        let band = flat([a,b,c,d])
        const wide = Math.hypot(b[0]-a[0],b[1]-a[1])
        if (wide > 6.3 && duck > 0.45 && Math.hypot(d[0]-a[0],d[1]-a[1]) > 4) {
          const p = (s,t) => mix(mix(a,b,r%2 ? s : 1-s),mix(d,c,r%2 ? s : 1-s),t)
          const inset = Math.min(0.26, 2.25/wide)
          band += flat([p(inset,0.09),p(1-inset,0.09),p(1-inset,0.70)])
          band += flat([p(inset,0.30),p(1-inset,0.91),p(inset,0.91)])
        }
        push('iron-' + tone, band)
      }
    }
  }
  function legs(profile) {
    for (const [x,y] of corners) frame(profile.map(([h,centre,w]) => rim(h,w,x*centre,y*centre)))
  }
  function arches() {
    for (const [x,y] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      if (depth([x,y]) <= 0) continue
      const p = (a,h,w) => at(x*w-y*a,y*w+x*a,h)
      const inner = [], outer = []
      for (let i = 0; i <= 12; i++) {
        const t = Math.PI*i/12, c = -Math.cos(t), s = Math.sin(t), w = 0.18-0.053*s
        inner.push(p(c*0.114,0.038+0.112*s,w))
        outer.push(p(c*0.128,0.038+0.132*s,w))
      }
      push('lit',flat([...inner,...outer.reverse()]))
      // A second line follows the curved iron web.
      line('seam',...inner.map((q,i) => mix(q,outer[12-i],0.46)))
    }
  }
  function railing() {
    if (duck < 0.6) return
    const a = rim(0.2,0.14), b = rim(0.228,0.14)
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4
      if (!shade(a[i],a[j],b[i])) continue
      line('rail',b[i],b[j])
      const posts = Math.hypot(b[i][0]-b[j][0],b[i][1]-b[j][1]) > 28 ? 7 : 4
      for (let t = 0; t <= posts; t++) line('seam',mix(a[i],a[j],t/posts),mix(b[i],b[j],t/posts))
    }
  }
  const parts = [
    [0, () => { for (const [x,y] of corners) deck(-0.027,0.014,0.047,{ x:x*0.172, y:y*0.172, roof:0.042, stone:true }) }],
    [0, () => { legs([[0.014,0.172,0.038],[0.091,0.132,0.034],[0.17,0.102,0.031]]); arches() }],
    [0, () => deck(0.17,0.2,0.14)],
    [1, () => { legs([[0.2,0.092,0.029],[0.28,0.069,0.026],[0.365,0.048,0.023]]); railing() }],
    [1, () => deck(0.365,0.4,0.082,{ windows:5 })],
    [2, () => frame([[0.4,0.062],[0.49,0.048],[0.57,0.037]].map(([h,w]) => rim(h,w)))],
    [2, () => deck(0.57,0.585,0.043)],
    [2, () => frame([[0.585,0.036],[0.675,0.03],[0.77,0.023],[0.855,0.018]].map(([h,w]) => rim(h,w)))],
    [2, () => deck(0.855,0.88,0.034,{ roof:0.04 })],
    [3, () => deck(0.88,0.92,0.031,{ windows:2 })],
    [3, () => deck(0.92,0.948,0.032,{ roof:0.012 })],
    [3, () => line('tip',at(0,0,0.948),at(0,0,1))],
  ]
  if (n[2] < 0) parts.reverse()
  for (const [floor, draw] of parts) if (grown[floor] > 0) draw()
  return { faces, layer: n[2] > 0 ? side > 0 ? 3 : 2 : side > 0 ? 1 : 0 }
}

/** Where the sun stands straight overhead, in the same axes as the dots. Good to about a degree. */
export function sunAt(date) {
  const day = date / 864e5 - 10957.5
  const mean = (357.528 + 0.9856003 * day) * DEG
  const along = (280.46 + 0.9856474 * day + 1.915 * Math.sin(mean) + 0.02 * Math.sin(2 * mean)) * DEG
  const tilt = 23.439 * DEG, up = Math.sin(tilt) * Math.sin(along)
  const spin = (280.46062 + 360.98564737 * day) * DEG
  const lon = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along)) - spin, flat = Math.sqrt(1 - up * up)
  return { up, zero: flat * Math.cos(lon), east: flat * Math.sin(lon) }
}

const wrap = a => a - TAU * Math.round(a / TAU)
const within = (v, most) => Math.max(-most, Math.min(most, v))

/** How far round a ball of radius 1 a finger at `x` has gone: exact on the face, then as if the ball were
    unrolled, so nothing races at the edge and a hand that leaves the ball still turns it. */
function round(x) {
  const face = 0.7, past = Math.abs(x) - face, extra = 1 / Math.sqrt(1 - face * face) - 1
  return past < 0 ? Math.asin(x) : Math.sign(x) * (Math.asin(face) + past + extra * 0.4 * (1 - Math.exp(-past / 0.4)))
}

/** @param {HTMLElement} element @param {{ clock?: () => number, drawn?: (facing: number, tip: number) => void, tower?: (up: boolean) => void }} [options] */
export function mount(element, { clock = Date.now, drawn, tower: told } = {}) {
  const svg = element.querySelector('.globe-figure')
  const [land, dusk, night, france] = ['land', 'dusk', 'night', 'france'].map(name => svg.querySelector('.globe-' + name))
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController(), { signal } = events
  let facing = HOME, speed = 0          // radians, radians per second
  let tip = 0, lean = 0                 // the same for the north, away from its pins
  let state = 'rest'                    // rest, held, loose (let go), home (coming back)
  let goal = HOME, swell = 1            // where home is, counted in whole turns, and how much of the pull is there
  let alone = 0, patience = PATIENCE    // seconds since the ball stood still
  let frame = 0, last = 0, visible = true, sun = sunAt(clock())
  let hand = null
  let bowed = false                     // it tips back from the tower as gently as it turns
  let aim = null                        // somebody points at a place: [facing, tip]
  let up = false, risen = 0             // the tower: asked for, and how much of it stands (0 to 1)
  /** The ball's place at rest: home, or France on the skyline while the tower stands. */
  const rests = () => up ? SHOW : aim ?? [HOME, 0]
  const growing = () => up ? risen < 1 : risen > 0
  let figure = null
  const add = name => document.createElementNS(svg.namespaceURI, name)

  function drawTower() {
    if (!risen) {
      figure?.remove()
      return
    }
    if (!figure) {
      figure = add('g')
      figure.setAttribute('class', 'globe-tower')
    }
    const { faces, layer } = tower(facing, tip, risen)
    const ball = svg.querySelector('.globe-ball')
    // Between the ball, its ring and the eye: four places.
    const next = [svg.querySelector('.iso-halo').nextSibling, ball, ball.nextSibling, null][layer]
    if (figure.parentNode !== svg || next !== figure && figure.nextSibling !== next) svg.insertBefore(figure, next)
    while (figure.childNodes.length < faces.length) figure.append(add('path'))
    ;[...figure.childNodes].forEach((path, i) => {
      const [tone, d] = faces[i] ?? ['', '']
      path.setAttribute('d', d)
      path.setAttribute('class', tone && 'tower-' + tone)
    })
  }
  function draw() {
    const now = picture(facing, sun, tip)
    land.setAttribute('d', now.land)
    night.setAttribute('d', now.night)
    dusk.setAttribute('d', now.dusk)
    france.setAttribute('d', now.france)
    drawTower()
    drawn?.(facing, tip)
  }
  function tell() {
    const degrees = Math.round(wrap(facing) / DEG)
    svg.setAttribute('aria-valuenow', degrees)
    svg.setAttribute('aria-valuetext', Math.abs(wrap(facing - rests()[0])) < 6 * DEG ? 'france' : `${Math.abs(degrees)}° ${degrees < 0 ? 'west' : 'east'}`)
  }
  function go(next) {
    state = next
    if (next === 'rest') {
      speed = lean = 0
      tell()
    }
    if (next === 'rest' && !growing()) {
      cancelAnimationFrame(frame)
      frame = 0
    } else if (!frame && visible) {
      last = 0
      frame = requestAnimationFrame(step)
    }
  }
  function settle() {
    ;[facing, tip] = rests()
    draw()
    go('rest')
  }
  /** Home is the next France on the ball's way, so it never has to turn round. */
  function comeHome(pull = 0) {
    swell = pull
    goal = rests()[0] + TAU * Math.round((facing + speed * 0.4 - rests()[0]) / TAU)
    go('home')
  }
  function step(now) {
    frame = 0
    let left = last ? within((now - last) / 1000, 0.05) : 1 / 60
    last = now
    const was = [facing, tip, risen], [, level] = rests(), time = left
    if (state === 'held') {
      const slip = Math.exp(-left / GRIP)
      hand.late = hand.late.map(v => Math.abs(v * slip) < 1e-4 ? 0 : v * slip)
      place()
    } else for (; left > 1e-6 && state !== 'rest'; left -= 1 / 240) {
      const dt = Math.min(left, 1 / 240)
      const pull = swell * swell * (3 - 2 * swell)
      lean -= ((tip - level) * UPRIGHT * (state === 'home' && bowed ? pull : 1) + lean * STEADY) * dt
      tip += lean * dt
      const upright = Math.abs(tip - level) < 0.001 && Math.abs(lean) < 0.01
      if (state === 'loose') {
        speed -= speed * FRICTION * dt
        speed = Math.abs(speed) < RUB * dt ? 0 : speed - Math.sign(speed) * RUB * dt
        if (Math.abs(speed) < 0.12) alone += dt
        if (calm.matches) { if (upright) { tip = level; draw(); return go('rest') } }
        else if (alone > patience) comeHome()
      } else {
        const off = facing - goal, brake = Math.min(1, swell * 2)
        swell = Math.min(1, swell + dt / SWELL)
        const [strong, drag] = up || aim ? [Math.max(PULL, 34), Math.max(DRAG, 9.6)] : [PULL, DRAG]
        speed -= (2 * Math.sin(within(off, Math.PI) / 2) * strong * pull + speed * (FRICTION + (drag - FRICTION) * brake)) * dt
        if (upright && Math.abs(off) < 0.001 && Math.abs(speed) < 0.01) return settle()
      }
      facing += speed * dt
    }
    // The ball first, then the tower.
    if (!up) risen = Math.max(0, risen - time / FALL)
    else if (risen || state !== 'home' || Math.abs(facing - goal) < 4 * DEG && Math.abs(tip - level) < 4 * DEG) risen = Math.min(1, risen + time / RISE)
    const moved = facing !== was[0] || tip !== was[1] || risen !== was[2]
    if (moved || hand?.moved) draw()
    if (hand) hand.moved = false
    // A still hand needs no frames: its next move asks for one.
    if (visible && (growing() || state !== 'rest' && !(state === 'held' && !moved))) frame ||= requestAnimationFrame(step)
  }

  function home() {
    if (state === 'held' || state === 'home' || up || aim) return
    if (calm.matches) return settle()
    // Already there: it nods, so the word and the ball are seen to belong together.
    const nod = state === 'rest' && Math.abs(wrap(facing - HOME)) < 0.01 && !speed
    if (nod) speed = -0.85
    comeHome(nod ? 1 : 0)
  }

  function stand(is) {
    if (up === is) return
    up = is
    told?.(is)
    bowed = !is
    if (calm.matches) {
      risen = +is
      if (!hand) settle(); else draw()
    } else if (state === 'rest' || state === 'home' || is && state === 'loose') comeHome(+is)
    else go(state)
  }

  function face(to) {
    if (!to && !aim) return
    aim = to
    bowed = !to
    if (up) return
    if (calm.matches) { if (!hand) settle() }
    else if (state !== 'held') comeHome(+!!to)
  }

  // ---- a hand. Along the equator it turns the ball, across it tips it: two straight directions of the screen,
  // so the same gesture always does the same thing.
  const { axis: A, front: F, along: [ax, ay] } = DATA
  function under(event) {
    const box = svg.getBoundingClientRect(), k = DATA.size / box.width / R
    const x = (event.clientX - box.left) * k - X / R, y = (event.clientY - box.top) * k - Y / R
    return [x * ax + y * ay, x * ay - y * ax]
  }
  /** How big the circle is that this point of the ball goes round: small near a pole. */
  function circle([x, y]) {
    const far = Math.max(1, Math.hypot(x, y) / 0.97), px = x / far, py = y / far, pz = Math.sqrt(1 - px * px - py * py)
    const up = py * Math.hypot(A[0], A[1]) + pz * A[2], front = pz * F[2] - py * Math.hypot(F[0], F[1])
    return Math.max(0.6, Math.hypot(px, up * Math.sin(tip) + front * Math.cos(tip)))
  }
  /** Where the hand wants the ball, before the bearing resists. */
  const wish = () => {
    const [x, y] = hand.at, [x0, y0] = hand.from
    return [hand.facing - round(x / hand.circle) + round(x0 / hand.circle), hand.tip + round(y) - round(y0)]
  }
  function place() {
    const [turn, up] = wish()
    facing = turn + hand.late[0]
    tip = TIP * Math.tanh((up + hand.late[1]) / TIP)
  }
  function hold(event, start = event) {
    if (start.button || !event.isPrimary || hand) return
    if (!up) clearTimeout(soon) // it's a hand that takes the ball, not one that points
    bowed = false
    const at = under(start), sure = event.pointerType === 'mouse'
    // The ball glides to a stop under the hand: it starts late by exactly what its speed still carries.
    const glide = [speed * GRIP, lean * GRIP]
    hand = { id: event.pointerId, sure, at, from: at, start: [start.clientX, start.clientY], circle: circle(at), trail: [], moved: false, was: state,
      facing: facing + glide[0], tip: TIP * Math.atanh(within(tip / TIP, 0.98)) + glide[1], late: [-glide[0], -glide[1]] }
    try { svg.setPointerCapture(event.pointerId) } catch { /* the finger has already gone */ }
    svg.toggleAttribute('data-held', true)
    go('held')
  }
  function follow(event) {
    if (event.pointerId !== hand?.id) {
      // A mouse that comes back over the ball is about to take it: no going home now.
      if (!hand && state === 'loose' && event.pointerType === 'mouse') alone = 0
      return
    }
    const before = wish()
    if (!hand.sure) { // a finger may be on its way down the page: the ball waits until it goes sideways
      const [dx, dy] = [event.clientX - hand.start[0], event.clientY - hand.start[1]].map(Math.abs)
      if (dx < 3 || dx < dy) return
      hand.sure = true
      hand.at = under(event)
      wish().forEach((v, i) => { hand.late[i] += before[i] - v }) // then it catches up, without a jump
    } else hand.at = under(event)
    hand.moved = true
    hand.trail.push([event.timeStamp, ...wish()])
    place()
    go('held')
  }
  /** The hand's speed when it let go: a straight line through its last moves. */
  function thrown(now) {
    const trail = hand.trail.filter(([t]) => now - t < 60)
    if (!trail.length) return [0, 0]
    if (now - trail.at(-1)[0] > 25) trail.push([now, ...trail.at(-1).slice(1)]) // it had stopped
    const mean = i => trail.reduce((sum, p) => sum + p[i], 0) / trail.length, t = mean(0)
    const wide = trail.reduce((sum, p) => sum + (p[0] - t) ** 2, 0)
    return [1, 2].map(i => wide < 30 ? 0 : trail.reduce((sum, p) => sum + (p[0] - t) * p[i], 0) / wide * 1000)
  }
  function release(event) {
    if (event.pointerId !== hand?.id) return
    const { late, was, sure } = hand, moved = hand.moved && hand.trail.at(-1)?.[0]
    // A page that takes the finger for its own scroll is not a throw.
    const [turn, up] = event.type === 'pointerup' ? thrown(event.timeStamp) : [0, 0]
    speed = calm.matches ? 0 : within(turn - late[0] / GRIP, TOP)
    lean = calm.matches ? 0 : within(up - late[1] / GRIP, TOP) * (1 - (tip / TIP) ** 2)
    hand = null
    svg.removeAttribute('data-held')
    if (!sure && was === 'home' && !calm.matches) comeHome()
    else leave(PATIENCE)
    if (!sure && event.type === 'pointerup' && onFrance(event)) { // a tap
      stand(true)
      later(false, 3000)
    }
    if (moved) last = moved // the hand has already done this part of the frame
  }
  function leave(seconds) {
    alone = 0
    patience = seconds
    tell()
    if (Math.abs(wrap(facing - rests()[0])) < 1e-4 && !speed && tip === rests()[1]) settle()
    else go('loose')
  }
  svg.addEventListener('pointerdown', event => { if (event.target.closest('.globe-ball, .globe-tower')) hold(event) }, { signal })
  svg.addEventListener('pointermove', follow, { signal })
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) svg.addEventListener(end, release, { signal })
  // Pointing at France, on the ball: the tower stands as long as the mouse stays on the globe. A tap shows it for a while.
  let soon = 0
  const later = (is, after) => { clearTimeout(soon); soon = setTimeout(stand, after, is) }
  function onFrance(event) {
    const see = axes(facing, tip), box = svg.getBoundingClientRect(), k = DATA.size / box.width
    const x = (event.clientX - box.left) * k - X, y = (event.clientY - box.top) * k - Y
    return see(PARIS, 2) > 0.2 && Math.hypot(x - see(PARIS, 0) * R, y - see(PARIS, 1) * R) < Math.max(20, 12 * k)
      && !document.documentElement.matches('.opening, .flying')
  }
  let pointing = false
  svg.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || hand) return
    const now = !up && onFrance(event)
    if (now !== pointing || up) { if (now) later(true, 90); else clearTimeout(soon) }
    pointing = now
  }, { signal })
  svg.addEventListener('pointerleave', event => {
    pointing = false
    if (event.pointerType === 'mouse') later(false, 120)
  }, { signal })
  svg.addEventListener('keydown', event => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (event.key !== 'Home' && !way || event.metaKey || event.ctrlKey || event.altKey || hand) return
    event.preventDefault()
    if (!way) return settle()
    facing += way * 10 * DEG   // no glide: a key held down is already a movement
    speed = 0
    draw()
    leave(3)
  }, { signal })

  // ---- nothing runs out of sight
  function look(now) {
    visible = now
    if (visible) { sun = sunAt(clock()); if (state === 'rest' && !growing()) draw(); else go(state) }
    else if (state === 'home' || state === 'loose') settle()
    else { cancelAnimationFrame(frame); frame = 0 }
  }
  // The sun goes on, a little at a time and never under a hand.
  const day = setInterval(() => { if (visible && state === 'rest') { sun = sunAt(clock()); draw() } }, 120e3)
  let inside = true
  const seen = new IntersectionObserver(entries => {
    const now = entries.at(-1).isIntersecting
    if (now !== inside) look((inside = now) && !document.hidden)
  })
  seen.observe(svg)
  document.addEventListener('visibilitychange', () => look(inside && !document.hidden), { signal })
  calm.addEventListener('change', () => { if (calm.matches && !hand) settle() }, { signal })

  svg.setAttribute('role', 'slider')
  svg.setAttribute('tabindex', '0')
  svg.setAttribute('aria-label', 'globe')
  svg.setAttribute('aria-valuemin', '-180')
  svg.setAttribute('aria-valuemax', '180')
  // An opening may show the far side of the world first (.globe-start): the ball waits there for wake().
  const elsewhere = getComputedStyle(svg.querySelector('.globe-start')).visibility === 'visible'
  svg.setAttribute('data-live', '')
  if (elsewhere && !calm.matches) {
    facing = START
    draw()
    tell()
  } else settle()

  const stop = () => {
    events.abort()
    clearTimeout(soon)
    figure?.remove()
    seen.disconnect()
    clearInterval(day)
    cancelAnimationFrame(frame)
    frame = 0
    state = 'rest'
    for (const name of ['data-held', 'data-live']) svg.removeAttribute(name)
  }
  stop.home = home
  stop.tower = is => { clearTimeout(soon); stand(!!is) }
  stop.face = face
  stop.take = (event, start) => { hold(event, start); follow(event) }
  stop.place = () => [facing, tip]
  stop.spins = () => state === 'held' || state === 'loose' && Math.abs(speed) > 0.3
  stop.wake = (push = DATA.push) => { if (state === 'rest') { speed = -push; comeHome(1) } }
  stop.turn = (angle, going = 0) => {
    if (hand) return
    up = false
    aim = null
    risen = 0
    if (state !== 'rest') go('rest')
    ;[facing, speed, tip] = [HOME + angle, going, 0]
    draw()
  }
  let calmer = 0
  stop.hurry = () => {
    if (hand || calm.matches) return
    ;[PULL, DRAG, UPRIGHT, STEADY] = [900, 60, 900, 60]
    comeHome(1)
    clearTimeout(calmer)
    calmer = setTimeout(() => { [PULL, DRAG, UPRIGHT, STEADY] = [11, 4.4, 80, 13] }, 400)
  }
  return stop
}
