// The four things that stand on the globe, one per topic, and how they're drawn: flat faces in three or
// four tones and an ink line, like the eiffel tower of globe.js. Everything is made of convex pieces.
//
//   draw(name, basis, act)   what to paint, far to near: [{ c, d, m? }]
//     basis  { o, u, v, n, k }: the foot, the two directions of the ground, up, and the height, in the
//            screen's axes [right, down, toward you] and its units
//     act    0 at rest, 1 when somebody points at it: its own small gesture
//
// Used by the page's first picture (Globe.astro, at build time) and by places.ts, every frame it moves.

const TAU = 2 * Math.PI
const tenth = v => Math.round(v * 10) / 10
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** The marks on the crane's key and on the mailbox: the ones of the sentence's icons, on 24 units. */
export const GITHUB = 'M9 22.6C4.4 21.3 1 17.1 1 12a11 11 0 1 1 22 0c0 5.1-3.4 9.3-8 10.6v-3.3q0-1.5-1-2.3c3.4-.4 5.6-1.8 5.6-5.3q0-2-1.4-3.4.4-1.6-.2-3.3-1.6 0-3.5 1.3a11 11 0 0 0-5 0Q7.6 5 6 5q-.6 1.7-.2 3.3-1.4 1.4-1.4 3.4c0 3.5 2.2 4.9 5.6 5.3q-1 .8-1 2.3Z'
export const X = 'M18.5 2H22L5.5 22H2ZM1.7 2h6.9l13.8 20h-6.9ZM5.2 3.9l11.2 16.2h2.5L7.7 3.9Z'

function range(count, f) {
  const values = new Array(count)
  for (let i = 0; i < count; i++) values[i] = f(i)
  return values
}
const circle = (count, f, spin = 0) => range(count, i => {
  const a = spin + TAU * i / count
  return f(Math.cos(a), Math.sin(a), i)
})
const xy = p => tenth(p[0]) + ' ' + tenth(p[1])
function path(points, close = true) {
  let d = 'M' + xy(points[0])
  for (let i = 1; i < points.length; i++) d += 'L' + xy(points[i])
  return close ? d + 'Z' : d
}
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

function hull(points) {
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = list => {
    const out = []
    for (const q of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop()
      out.push(q)
    }
    out.pop()
    return out
  }
  return half(points).concat(half(points.reverse()))
}

// A band between two convex rims. Project each vertex once, then shade only the visible
// faces. Details are drawn in the same pass as their host so they can't sort through it.
function pen({ o, u, v, n, k }) {
  const paths = []
  const at = ([x, y, h]) => [
    o[0] + k * (x * u[0] + y * v[0] + h * n[0]),
    o[1] + k * (x * u[1] + y * v[1] + h * n[1]),
    o[2] + k * (x * u[2] + y * v[2] + h * n[2]),
  ]
  const put = (c, d) => {
    const last = paths[paths.length - 1]
    if (last && last.c === c && !last.m) last.d += d
    else paths.push({ c, d })
  }
  const face = (c, points) => put(c, path(points.map(at)))
  const line = (c, points) => points.length > 1 && put(c, path(points.map(at), false))
  const disc = (c, x, y, h, r) => face(c, circle(12, (a, b) => [x + a * r, y, h + b * r]))
  function mark(d, x, y, h, s) {
    const way = u[0] * n[1] - u[1] * n[0] < 0 ? 1 : -1
    const a = at([x - way * s, y, h + s]), f = k * s / 12
    paths.push({ c: 'p-mark', d, m: [way * u[0], way * u[1], -n[0], -n[1]].map(w => +(w * f).toFixed(4)).concat(tenth(a[0]), tenth(a[1])) })
  }
  function band(hue, bottom, top, { edge = 'p-edge', facets, detail, liquid, upright = true } = {}) {
    const a = bottom.map(at), b = top.map(at), count = a.length
    const outline = path(hull(a.concat(b)))
    // When another link is active these stand at 46%. Keep the silhouette
    // and material, skip hidden facets on parts only a few pixels wide.
    if (k < 80 && !liquid) {
      put('p-' + hue + (hue === 'ink' ? ' p-side' : ' p-lit') + (edge ? '' : ' p-bare'), outline)
      return
    }
    // A convex band with every vertex above the waterline is dry. This
    // skips all the neck intersections except when the flask tips over.
    if (liquid && a.every(q => liquid(q) < 0) && b.every(q => liquid(q) < 0)) liquid = null
    const tones = {}, seams = [], visible = [], surface = []
    // All rims run counterclockwise in their local plane. A plate's second axis
    // is height in place of depth, and the crane's local frame is mirrored.
    function paint(points, normal, material) {
      const [x, y, z] = normal
      const light = (-0.72 * x - 0.5 * y + 0.48 * z) / Math.sqrt(x*x + y*y + z*z)
      const tone = light > 0.62 ? 'top' : light > 0.12 ? 'lit' : light > -0.35 ? 'side' : 'dark'
      const c = 'p-' + material + ' p-' + tone + ' p-bare'
      // Keep references only. The underpaint uses the outline directly.
      ;(tones[c] ??= []).push(points)
    }
    function side(points, direction, i) {
      const p = points[0], q = points[1], r = points[points.length - 1]
      const z = cross(p, q, r) * direction
      if (z <= 1e-8 && !liquid) return
      const x = ((q[1]-p[1])*(r[2]-p[2]) - (q[2]-p[2])*(r[1]-p[1])) * direction
      const y = ((q[2]-p[2])*(r[0]-p[0]) - (q[0]-p[0])*(r[2]-p[2])) * direction
      const normal = [x, y, z]
      if (z > 1e-8) paint(points, normal, hue)
      if (liquid) {
        const wet = []
        let prev = r, level = liquid(r)
        for (const point of points) {
          const next = liquid(point)
          if ((level > 0) !== (next > 0)) {
            const t = level / (level - next)
            const cut = [prev[0] + (point[0] - prev[0]) * t, prev[1] + (point[1] - prev[1]) * t]
            wet.push(cut)
            surface.push(cut)
          }
          if (next > 0) wet.push(point)
          prev = point
          level = next
        }
        if (z > 1e-8 && wet.length > 2) paint(wet, normal, 'coral')
      }
      if (z > 1e-8 && i != null) {
        visible.push(i)
        if (facets) seams.push(path(points))
      }
    }
    const winding = upright ? handed : -handed
    side(a, -winding)
    side(b, winding)
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      side([a[i], a[j], b[j], b[i]], winding, i)
    }
    // The largest group supplies the underpaint, covering antialias gaps.
    let base
    for (const c in tones) if (c.startsWith('p-' + hue + ' ') && (!base || tones[c].length > tones[base].length)) base = c
    put(base || 'p-' + hue + ' p-lit p-bare', outline)
    for (const c in tones) if (c !== base) for (const polygon of tones[c]) put(c, path(polygon))
    if (surface.length > 2) {
      const cut = hull(surface)
      if (cut.length > 2) put('p-meniscus', path(cut))
    }
    if (seams.length) put(facets, seams.join(''))
    if (detail) detail(visible)
    if (edge) put(edge, outline)
  }
  const handed = (u[0] * v[1] - u[1] * v[0]) * n[2] + (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] > 0 ? 1 : -1
  const plate = (hue, points, y0, y1, opts) => band(hue, points.map(([x, h]) => [x, y0, h]), points.map(([x, h]) => [x, y1, h]), { ...opts, upright: false })
  const box = (hue, x0, x1, y0, y1, h0, h1, opts = { facets: 'p-seam' }) =>
    plate(hue, [[x0,h0], [x1,h0], [x1,h1], [x0,h1]], y0, y1, opts)
  const ring = (r, h, lean = 0, count = k < 80 ? 10 : n[2] < 0 ? 14 : 20, spin = 0) => circle(count, (x, y) => [lean*h + r*x, r*y, h], spin)
  const turned = (hue, r, h, radius, height, opts, lean = 0) => band(hue, ring(r,h,lean), ring(radius,height,lean), opts)
  const contour = points => put('p-edge',path(hull(points.map(at))))
  return { paths, at, contour, face, line, mark, disc, band, box, plate, turned, ring, u, v, n, k }
}

// Stacked parts meet at a plane perpendicular to the local axis.
function stack(depth, ...parts) {
  if (depth < 0) parts.reverse()
  for (const draw of parts) draw()
}

// The surface cuts the conical wall in the camera's frame. Give the surface a little
// depth so its far edge is visible. The same cut works when the flask flies sideways.
function experiments(p, act) {
  const centre = p.at([0, 0, 0.294])
  const liquid = q => q[1] - centre[1] - 0.32 * (q[2] - centre[2])
  const up = 0.85 + 0.17 * act
  const side = Math.atan2(p.v[2], p.u[2])
  const tick = (h, length) => {
    const r = 0.33 - (h - 0.055) * 0.215 / 0.585
    return range(4, i => {
      const a = 1.91 + i * length / (3*r)
      return [r*Math.cos(a), r*Math.sin(a), h]
    })
  }
  stack(p.n[2],
    () => p.turned('glass', 0.302, 0, 0.33, 0.055),
    () => p.turned('glass', 0.33, 0.055, 0.115, 0.64, {
      liquid,
      detail() {
        if (p.k < 70 || Math.cos(side - 2.03) < 0.53) return
        for (let i = 0; i < 5; i++) {
          const points = tick(0.116 + i*0.052, i % 2 ? 0.044 : 0.084)
          p.line('p-scale', points)
        }
      },
    }),
    () => p.turned('glass', 0.115, 0.64, 0.115, 0.79, { liquid }),
    () => {
      p.turned('glass', 0.154, 0.79, 0.154, 0.855)
      if (p.n[2] > 0) {
        p.face('p-brick p-top', p.ring(0.154, 0.855))
        p.face('p-ink p-lit', p.ring(0.105, 0.855))
      }
    },
    () => p.turned('coral', 0.097, up, 0.112, up + 0.052),
    () => {
      p.turned('wood', 0.113, up + 0.052, 0.127, up + 0.165)
      if (p.n[2] > 0) {
        p.face('p-wood p-lit p-fine', p.ring(0.127, up + 0.165))
        if (p.k > 70) for (const [x,y,w] of [[-0.085,-0.025,0.038],[-0.022,-0.068,0.027],[0.036,-0.021,0.04],[-0.043,0.044,0.052],[0.045,0.065,0.016]]) {
          p.line('p-grain', [[x,y,up+0.165], [x+w,y-0.009,up+0.165]])
        }
      }
    })
}

// A two-chord truss. The gap between braces is open to the ball behind it.
function github(p, act) {
  const near = p.v[2] < 0 ? -1 : 1
  const x = -0.206, m = 0.29, h = 0.358 - 0.137*act
  function truss(start, end, width, count, vertical) {
    const corner = (t, s) => vertical ? [x+s, 0, t] : [t, 0, 0.963+s]
    const braces = range(count+1, i => corner(start + i*(end-start)/count, (i%2 ? 1 : -1)*width))
    const rails = [-width,width].map(d => [corner(start,d), corner(end,d)])
    const small = p.k < 85 ? ' p-small' : ''
    for (const c of ['p-girder'+small,'p-strut'+small]) {
      for (const t of [start,end]) p.line(c,[corner(t,-width),corner(t,width)])
      p.line(c, braces)
      for (const rail of rails) p.line(c, rail)
    }
  }
  function tower() {
    truss(0.05, 0.91, 0.062, 6, true)
    p.box('violet', -0.289,-0.123,-0.1,0.1,0,0.07)
    p.box('violet', -0.195,-0.047,-0.09,0.09,0.732,0.906)
    if (Math.abs(p.v[2]) > 0.15) {
      const y = near*0.09
      p.face('p-cab', [[-0.172,y,0.788],[-0.067,y,0.788],[-0.067,y,0.884],[-0.172,y,0.884]])
      p.line('p-fine', [[-0.135,y,0.788],[-0.135,y,0.884]])
    }
  }
  function arm() {
    p.line('p-edge', [[-0.45,0,1.013],[x,0,1.167],[0.51,0,1.013]])
    p.line('p-edge', [[x,0,1.167],[x,0,1.013]])
    p.disc('p-brass p-top',x,0,1.167,0.023)
    truss(-0.49,0.565,0.05,9,false)
    p.box('ink', -0.511,-0.365,-0.072,0.072,0.784,0.943)
    p.line('p-seam', [[-0.511,near*0.072,0.858],[-0.365,near*0.072,0.858]])
    if (p.k < 80) return
    const y = near*0.032
    p.plate('ink',[[m-0.052,0.892],[m+0.052,0.892],[m+0.073,0.98],[m-0.073,0.98]],-0.029,0.029)
    p.disc('p-brass p-lit', m,y,0.949,0.047)
    const a = act*2.7
    p.line('p-edge', [-1,1].map(s => [m+s*0.03*Math.cos(a),y,0.949+s*0.03*Math.sin(a)]))
  }
  function load() {
    p.line('p-edge', [[m,0,0.947],[m,0,h+0.444]])
    p.disc('p-brass p-lit',m,0,h+0.411,0.036)
    p.disc('p-ink p-lit p-bare',m,0,h+0.411,0.016)
    p.line('p-edge',[[m,0,h+0.38],[m,0,h+0.36]])
    const square = (s, y) => [[m-s,y,h+0.18-s],[m+s,y,h+0.18-s],[m+s,y,h+0.18+s],[m-s,y,h+0.18+s]]
    p.box('violet',m-0.18,m+0.18,-0.076,0.076,h,h+0.36)
    if (Math.abs(p.v[2]) > 0.08) {
      const y = near*0.076
      p.face('p-violet p-side p-inset',square(0.155,y))
      p.mark(GITHUB,m,y,h+0.18,0.131)
    }
  }
  function wall() {
    p.box('brick', 0.012,0.47,-0.148,0.148,0,0.105)
    p.line('p-seam', [[0.203,near*0.148,0],[0.203,near*0.148,0.105]])
    if (p.n[2] > 0) p.line('p-seam', [[0.203,0.148,0.105],[0.203,-0.148,0.105]])
    p.box('brick', 0.012,0.131,-0.148,0.148,0.105,0.21)
  }
  stack(p.n[2], () => stack(p.u[2],tower,() => stack(p.n[2],wall,load)),arm)
}

// The badge stays on the pressed door. A letter can come through the little slot below it.
function x(p, act) {
  const w = 0.225, back = -0.31, front = 0.232, low = 0.36, side = 0.717
  const arch = (r, base) => [[-r, base],[r, base], ...range(15, i => {
    const a = i * Math.PI / 14
    return [r*Math.cos(a),side+r*Math.sin(a)]
  })]
  function post() {
    p.box('wood', -0.064,0.064,-0.079,0.043,0,p.k < 80 ? low : 0.305)
    if (p.v[2] > 0.25 && p.k > 68) {
      p.line('p-grain', [[-0.032,0.043,0],[-0.032,0.043,0.092],[-0.013,0.043,0.16],[-0.022,0.043,0.305]])
      p.line('p-grain', [[0.024,0.043,0.115],[0.033,0.043,0.305]])
    }
    if (p.k < 80) return
    p.box('brass', -0.12,0.12,-0.121,0.112,0.305,low)
    if (p.v[2]>0.25) for (const i of [-1,1]) p.disc('p-ink p-lit p-bare',i*0.075,0.112,0.332,0.013)
  }
  function shell() {
    p.plate('ink',arch(w,low),back,front)
    if (p.k >= 80 && p.u[2] < -0.07) {
      p.line('p-seam', [[-w,back,0.418],[-w,front,0.418]])
      p.line('p-seam', [[-w,back+0.043,0.418],[-w,back+0.043,side]])
      for (const y of [back+0.09,front-0.07]) {
        p.face('p-brass p-lit p-bare',circle(10,(a,b)=>[-w,y+0.022*a,0.473+0.022*b]))
      }
    }
    if (p.k >= 80 && p.n[2] > 0.1) {
      p.line('p-seam', arch(w,low).slice(2).map(([a,h])=>[a,back+0.043,h]).filter(([a,,h])=>a*p.u[2]+(h-side)*p.n[2]>0))
    }
    if (p.v[2] <= 0.025) return
    const toDoor = ([a,h]) => [a,front,h]
    p.face('p-ink p-side p-inset',arch(w,low).map(toDoor))
    p.face('p-seam',arch(0.198,0.395).map(toDoor))
    p.mark(X,0,front,0.711,0.14)
    p.face('p-slot', [[-0.171,0.45],[0.171,0.45],[0.171,0.509],[-0.171,0.509]].map(toDoor))
    if (p.k >= 80) for (const i of [-1,1]) {
      p.box('brass',i*0.152-0.04,i*0.152+0.04,front,front+0.022,0.363,0.406)
      p.disc('p-ink p-side p-bare',i*0.152,front+0.022,0.384,0.011)
    }
    const end = front + 0.255 + 0.175*act
    p.box('brick',-0.149,0.149,front,end,0.465,0.492)
    if (p.n[2] > 0) p.line('p-fold', [[-0.149,end,0.492],[0,end-0.129,0.492],[0.149,end,0.492]])
  }
  // The flag pivots on the outer return of the door. Its brass pin goes through
  // both the stem and the hem, so the attachment stays visible from the front.
  function flag() {
    const angle = 0.105 + act * 0.22, c = Math.cos(angle), s = Math.sin(angle)
    const point = (x,h) => [0.202 + x*c + h*s, 0.66 + h*c - x*s]
    const panel = (left,bottom,right,top) => p.plate('coral', [
      point(left,bottom), point(right,bottom), point(right,top), point(left,top),
    ], front, front+0.036, { facets:'p-hem' })
    panel(-0.029,0,0.029,0.419)
    panel(-0.029,0.419,0.152,0.615)
    if (p.v[2] > 0.06) {
      p.disc('p-brass p-top',0.202,front+0.036,0.66,0.048)
      p.disc('p-ink p-lit p-bare',0.202,front+0.036,0.66,0.018)
    }
  }
  stack(p.n[2],post,() => stack(p.v[2],shell,flag))
}

function blog(p, act) {
  const lean = 0.14 + 0.1*Math.sin(act*TAU), spin = 0.035 + 0.38*act
  const hex = (r,h) => p.ring(r,h,lean,6,spin)
  const point = (a,h,r=0.105) => [lean*h+r*Math.cos(a),r*Math.sin(a),h]
  const near = Math.atan2(p.v[2],p.u[2]-lean*p.n[2])
  function barrel() {
    p.band('jade',hex(0.105,0.235),hex(0.105,0.834), {
      edge: null,
      detail(visible) {
        for (const i of visible) {
          const a = spin + i*TAU/6, b = a + TAU/6
          const on = (s,t) => {
            const l = point(a,t), r = point(b,t)
            return [l[0]+s*(r[0]-l[0]), l[1]+s*(r[1]-l[1]), t]
          }
          p.line('p-ridge',[on(0,0.235),on(0,0.834)])
          const cut = range(7, j => on(j/6,0.235 + j*(6-j)*0.007))
          p.face('p-wood p-lit p-bare',cut)
          p.line('p-ridge',cut)
          if (i !== 1 || p.k < 70 || Math.cos((a+b)/2-near)<0.47) continue
          // The grade, stamped into one flat of the barrel.
          for (const stroke of [
            [[0.25,0.63],[0.75,0.63]],[[0.25,0.675],[0.75,0.675]],[[0.5,0.63],[0.5,0.675]],
            [[0.25,0.705],[0.75,0.705],[0.75,0.745],[0.62,0.757],[0.5,0.742],[0.38,0.755],[0.25,0.742],[0.25,0.705]],
            [[0.5,0.705],[0.5,0.742]],
          ]) p.line('p-stamp',stroke.map(([s,t])=>on(s,t)))
        }
      },
    })
  }
  function ferrule() {
    p.turned('brass',0.106,0.834,0.106,0.977, {
      detail() {
        for (const h of [0.863,0.948]) p.line('p-groove',range(11,i=>point(near+(i-5)*TAU/20,h,0.106)))
        if (p.k>68) for (let i=0;i<16;i++) {
          const a = spin + i*TAU/16
          if (Math.cos(a-near)>0.12) p.line('p-groove',[point(a,0.885,0.106),point(a,0.926,0.106)])
        }
      },
    },lean)
  }
  stack(p.n[2],
    () => p.band('ink',hex(0.005,0),hex(0.034,0.082)),
    () => {
      const start = hex(0.034,0.082), shoulder = hex(0.105,0.235)
      stack(p.n[2], () => p.band('wood',start,shoulder,{
        edge: null,
        detail(visible) {
          for (const i of visible) p.line('p-grain',[start[i], shoulder[i]])
        },
      }), barrel)
      p.contour([...start,...shoulder,...hex(0.105,0.834)])
    }, ferrule,
    () => {
      const end = p.ring(0.089,1.083,lean).map(([x,y,h]) => [x,y,h+0.18*y])
      p.band('coral',p.ring(0.098,0.977,lean),end)
      if (p.n[2]-0.18*p.v[2]>0) p.face('p-coral p-top p-fine',end)
    })
}

const things = { experiments, github, x, blog }
export function draw(name, basis, act = 0) {
  const p = pen(basis)
  things[name](p, clamp(act, -0.2, 1.3))
  return p.paths
}

/** The place it left, or hasn't taken yet: a ring of dashes on the ground, like in the icons. */
export function slot({ o, u, v, k }, r) {
  const at = a => [0, 1].map(i => tenth(o[i] + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * k * r))
  return 'M' + Array.from({ length: 24 }, (_, i) => at(TAU * i / 24).join(' ')).join('L') + 'Z'
}
