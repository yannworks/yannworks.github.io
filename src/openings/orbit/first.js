// The orbit, before the first frame: this file is written inside the page (src/pages/index.astro).
// The page is empty. The globe falls onto it from above the window, a copy of the sentence's icons already circling
// it, and the text comes in (opening.css). The text is closed up where the icons will land.
// opening.ts does the rest with the same `window.moons`.
;(() => {
  if (window.moons) return   // opening.ts asks for it too, for a page that came without it
  const root = document.documentElement
  const $ = (css, from = document) => from.querySelector(css), $$ = (css, from = document) => [...from.querySelectorAll(css)]
  const TAU = 2 * Math.PI

  // ---- the ring, in the plane of the equator. Vectors are [right, down, toward you]: the globe's own (globe.js).
  const EAST = [0.9106, 0.4132, 0], FRONT = [-0.1875, 0.4132, 0.8912], AXIS = [0.3682, -0.8115, 0.4537]
  const DRIFT = 0.5        // radians a second, while the page gets ready
  const WAIT = 4           // and for how many seconds at most
  const EYE = 5.2          // how far we stand from it, in globes: smaller is deeper
  // Where they start, in turns ahead of the front. The first icon of the sentence is well before the others: it's
  // alone when it runs into the name. The next ones leave on the left.
  const LEAD = 0.55, LEFT = [0.44, 0.06]
  const LAND = 420         // ms after the first frame: the foot of the globe touches the page
  const TILT = 5           // degrees: it touches with one edge of its foot, then stands
  const BOB = 0.3          // what circles it isn't held by anything: it sinks a little further (in globes), and comes back up

  const M = (window.moons = { DRIFT, list: [], globe: null, layer: null, place, track, build, cut, clear, still, bob })

  // ---- the fall, in ms after the first frame
  const above = ms => ms < LAND ? -(M.globe.y + 1.75 * M.globe.r) * (1 - (ms / LAND) ** 2) : 0
  /** How far under its place on the ring an icon still is. */
  function bob(ms) {
    const s = ms - LAND
    return s < 0 ? above(ms) : BOB * 1.75 * M.globe.r * Math.exp(-s / 170) * Math.sin(s / 72)
  }
  function lean(ms) {
    const s = (ms - LAND) / 110
    return s < 0 ? TILT : s < 1 ? TILT * (1 - s * s) : s < 2.4 ? 1.1 * Math.sin((Math.PI * (s - 1)) / 1.4) : 0
  }
  function fall() {
    const globe = $('.globe'), length = LAND + 300, looks = []
    for (let ms = 0; ms <= length; ms += 10) looks.push({ transform: `translateY(${above(ms).toFixed(1)}px) rotate(${lean(ms).toFixed(2)}deg)` })
    globe.style.transformOrigin = '66% 90%'      // the edge of the foot it lands on
    const runs = [
      globe.animate(looks, { duration: length, id: 'come' }),
      // Its shadow is on the page, not under it in the air.
      $('.iso-halo', globe).animate([{ opacity: 0 }, { opacity: 0, offset: 0.75 }, {}], { duration: LAND + 80, id: 'come' }),
    ]
    // Somebody took the page before the opening: it's simply there.
    new MutationObserver((_, watch) => {
      if (root.classList.contains('opening')) return
      watch.disconnect()
      for (const run of runs) run.cancel()
      globe.style.transformOrigin = ''
    }).observe(root, { attributeFilter: ['class'] })
  }
  /** To measure the page as it will be: what's still coming in is in its place, until the answer is called. */
  function still() {
    const coming = document.getAnimations().filter(a => a.id === 'come' || a.animationName?.startsWith('come-')).map(a => [a, a.startTime, a.currentTime])
    for (const [a] of coming) a.currentTime = 1e5
    return () => { for (const [a, start, now] of coming) if (start === null) a.currentTime = now; else a.startTime = start }
  }

  const spread = ([from, to], i, n) => from + ((to - from) * i) / Math.max(1, n - 1)

  /** Where a moon is once it has gone round to `turn` (radians): its middle, its size, and how near it is (-1 to 1).
      Over the globe it's in front of it or behind. Beside it, it passes under the words. */
  function place(moon, turn) {
    const { x, y, r, wide } = M.globe, c = Math.cos(turn), s = Math.sin(turn)
    const [a, b, z] = [0, 1, 2].map(i => (FRONT[i] * c + EAST[i] * s) * wide * moon.far + AXIS[i] * r * moon.high)
    const near = (EYE * r) / (EYE * r - z)
    const depth = Math.round((z / wide) * 20), size = M.globe.icon * near, off = Math.hypot(M.globe.over + a * near, b * near) > 1.14 * r + size / 2
    return { x: x + M.globe.over + a * near, y: y + b * near, size, z: z / wide, level: depth < 0 || off ? depth - 30 : depth + 1, lean: moon.lean + 7 * Math.sin(turn * 2 + moon.lean) }
  }

  /** Draws a path once and for all: `at(ms)` gives a place, the browser plays it without this page's help. */
  function track(moon, at, length, big = moon.big) {
    const looks = [], levels = [], n = Math.max(2, Math.ceil(length / 16.67))
    for (let i = 0; i <= n; i++) {
      const p = at((i / n) * length)
      looks.push({ transform: `translate(${(p.x - big / 2).toFixed(2)}px,${(p.y - big / 2).toFixed(2)}px) rotate(${p.lean.toFixed(2)}deg) scale(${(p.size / big).toFixed(4)},${((p.size * (p.flat ?? 1)) / big).toFixed(4)})` })
      levels.push({ zIndex: p.level })
    }
    const old = moon.el.getAnimations()
    moon.runs = [looks, levels].map(frames => moon.el.animate(frames, { duration: length, fill: 'both' }))
    for (const run of old) run.cancel()
  }

  function build() {
    const ball = $('.globe-skin').getBoundingClientRect(), r = ball.width / 2, x = ball.left + r + scrollX, y = ball.top + r + scrollY
    // Close to the edge of a small screen, the ring is tighter and moves over a little: nothing goes out of sight.
    const wide = Math.max(1.5 * r, Math.min(1.78 * r, (root.clientWidth - x) / 1.1)), icon = Math.max(32, 0.5 * r)
    M.globe = { x, y, r, wide, icon, over: Math.min(0, root.clientWidth - icon / 2 - 0.95 * wide - x) }
    M.layer ??= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'moons', ariaHidden: 'true' }))
    M.layer.replaceChildren()
    const signs = $$('.lead [data-icon]')      // only the sentence's: each brings up its thing on the ball when it lands
    M.list = signs.map((sign, i) => {
      const el = document.createElement('div'), ico = $('.ico', sign), big = icon * 1.6
      el.className = 'moon'
      el.style.width = el.style.height = big + 'px'
      el.append($('svg', ico).cloneNode(true))
      M.layer.append(el)
      return {
        el, ico, sign, big, name: sign.dataset.icon,
        start: TAU * (!i ? LEAD : spread(LEFT, i - 1, signs.length - 1)),
        far: [1, 1.09, 0.95][i % 3], high: [0.06, -0.14, 0.2, -0.04][i % 4], lean: [-8, 6, 10, -5, 7][i % 5],
      }
    })
  }

  // ---- the text. Its place on the page never changes: only pieces of it are moved, and put back.
  function cut() {
    clear()
    for (const line of $$('.lead .line')) {
      const key = $('.key', line), moon = M.list.find(m => m.sign === key)
      if (!moon) continue
      const bits = $$('.bit', line)
      const below = bits.filter(bit => bit.getBoundingClientRect().top > line.getBoundingClientRect().top + 20)
      const height = line.offsetHeight
      line.classList.add('fixed')
      for (const bit of below) bit.classList.add('below')
      // What comes after the icon, on the same row.
      moon.tails = []
      const text = key.nextSibling
      if (text?.nodeType === 3 && text.data) {
        const tail = Object.assign(document.createElement('span'), { className: 'cut', textContent: text.data })
        text.replaceWith(tail)
        moon.tails.push(tail)
      }
      const next = $('.bit', line)
      if (next && !next.contains(key) && !below.includes(next)) moon.tails.push(next)
      if (line.offsetHeight !== height) { uncut(line); moon.tails = []; continue }      // too narrow for this: the icon just lands
      if (key.matches('.mark')) {
        // The mark's word is written out until its key lands on it.
        const said = Object.assign(document.createElement('span'), { className: 'said' })
        said.append(moon.name)
        moon.said = said
        key.append(said)
        const wide = said.getBoundingClientRect().width, end = Math.max(...moon.tails.map(t => t.getBoundingClientRect().right))
        moon.room = wide + 1 - key.getBoundingClientRect().width
        if (end + moon.room > root.clientWidth - 6) { said.remove(); moon.said = null; moon.room = 0 }
      } else {
        const word = document.createRange()
        word.selectNode(key.firstChild)
        moon.room = word.getBoundingClientRect().right - key.getBoundingClientRect().right
      }
    }
  }
  function uncut(line) {
    $('.said', line)?.remove()
    for (const box of $$('.key, .bit', line).concat(line)) {
      const cuts = [...box.childNodes].filter(n => n.classList?.contains('cut'))
      if (!cuts.length) continue
      cuts[0].before(cuts.map(c => c.textContent).join(''))
      for (const c of cuts) c.remove()
      box.normalize()
    }
    line.classList.remove('fixed')
    for (const bit of $$('.bit', line)) { bit.classList.remove('below', 'away'); bit.removeAttribute('style') }
  }
  /** The text is plain text again. */
  function clear() {
    for (const line of $$('.lead .line.fixed')) uncut(line)
    for (const moon of M.list) moon.tails = moon.said = null
  }

  M.close = () => { for (const moon of M.list) for (const tail of moon.tails ?? []) { tail.style.setProperty('--room', moon.room.toFixed(2) + 'px'); tail.classList.add('away') } }

  // ---- the first frame
  if (!root.classList.contains('opening') || getComputedStyle(root).getPropertyValue('--opening').trim() !== 'orbit') return
  const back = still()
  build()
  cut()
  M.close()
  back()
  root.classList.add('coming')
  fall()
  // The font can come in after the first frame.
  document.fonts.ready.then(() => { if (!root.classList.contains('flying') && M.list.length) { const back = still(); cut(); M.close(); back() } })
  for (const moon of M.list) track(moon, ms => { const p = place(moon, moon.start + (DRIFT * ms) / 1000); return { ...p, y: p.y + bob(ms) } }, WAIT * 1000)
})()
