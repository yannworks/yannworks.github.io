import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type PointerEvent } from 'react'
import { ANSWER, EASE, REAL, SLIDE, advance, jump, lessMotion, spring } from '../../motion'
import { useFrames } from '../../useFrames'
import './TapeMeasure.css'

export type TapeMeasureProps = {
  /** Width of the page at first, in its own pixels. By default all there's room for, or a tablet's where the case is on the page. */
  defaultValue?: number
  /** Called when the width settles or changes under the hand. */
  onValueChange?: (width: number) => void
  /** The HTML of the page to lay out. By default, the page this component sits on, as the server sends it. */
  html?: () => Promise<string>
} & Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'>

/* A steel tape that sets the width of a page. The page is a real one, in a frame of that width:
   its own styles and breakpoints answer. Scripts are taken out, so it never loads itself again. */

const MIN = 320
const STOPS: Record<number, string> = { 320: 'small phone', 390: 'phone', 768: 'tablet', 1024: 'small laptop', 1440: 'laptop' }
/** Below this width of ours, the case sits on top of the page instead of beside it. */
const NARROW = 560
/** There, how much of the page shows: its introduction, up to the last line (TapeMeasure.css has the same). */
const INTRO = 672

/** How near a common size the tape clicks into it, in pixels of the screen. */
const CLICK = 7
/** A flick towards the case faster than this lets the spring take the tape home, in px/s. */
const HOME_FLICK = -1300
/** The spring in the case: how hard it pulls, the jolt when the lock opens, how fast it can go,
    and what's left after the landing. */
const PULL = 5200
const RELEASE = -420
const TOP_SPEED = 3400
const REBOUND = 0.16

/** The outline of the case. */
const BACK = 'M49 2H109Q112 2 112 5V107Q112 110 109 110H49Q1 110 1 56T49 2Z'

type Mode = 'still' | 'held' | 'glide' | 'home'

/** Where everything is, for the room there is. Screen pixels, except `max` and `lead`: page pixels. */
function lay(room: number) {
  // A window squeezed to nothing for a moment: with no room at all, the marks would never end.
  const width = Math.max(160, room)
  if (width < NARROW) {
    const max = 1024
    const scale = (width - 34) / max
    const size = Math.min(90, MIN * scale - 12)
    const tape = 24 + size * 0.79
    return {
      narrow: true, width, height: tape + 9 + INTRO * scale, max, scale, size,
      case: { x: 12, y: 24 }, mouth: 12 + size, page: 12, tape, thick: 24, step: 20,
      // The case lies on the page here, so its own length counts, as printed on the real ones.
      lead: size / scale,
    }
  }
  const max = 1440
  const size = width < 760 ? 92 : 118
  const page = 20 + size
  return {
    narrow: false, width, height: Math.max(330, width * 0.351), max, scale: (width - page - 32) / max, size,
    case: { x: 20, y: 25 }, mouth: page, page, tape: 25 + size * 0.2, thick: 27, step: width < 760 ? 20 : 10,
    lead: 0,
  }
}
type Layout = ReturnType<typeof lay>

export function TapeMeasure({ defaultValue, onValueChange, html = thisPage, className, 'aria-label': label = 'width of the page', ...rest }: TapeMeasureProps) {
  const root = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const tape = useRef<SVGSVGElement>(null)
  const body = useRef<HTMLButtonElement>(null)
  const digits = useRef<SVGTextElement>(null)
  const word = useRef<SVGTextElement>(null)
  const hook = useRef<HTMLDivElement>(null)
  const news = useRef<HTMLSpanElement>(null)
  const clip = useId()

  const [width, setWidth] = useState(940)
  const at = useMemo(() => lay(width), [width])
  const marks = useMemo(() => print(at), [at])
  const start = clamp(defaultValue ?? (at.narrow ? 768 : at.max), MIN, at.max)
  // The first picture is in the HTML, before any script.
  const first = useMemo(() => drawTape(at, marks, start, droop(start, at)), [at, marks, start])

  // Everything that moves. Lengths in page pixels, speeds in screen pixels a second.
  const s = useRef({
    mode: 'still' as Mode, w: start, v: 0, to: start,
    sag: spring(droop(start, at), 0.04), wave: 0, turn: 0, lean: spring(0, 0.04), told: start, used: false, pressed: false,
  }).current
  const live = useRef({ at, marks, onValueChange })
  live.current = { at, marks, onValueChange }

  const draw = useCallback(() => {
    const { at, marks } = live.current
    const w = Math.max(0, s.w)
    const d = drawTape(at, marks, w, s.sag.x, s.wave, s.turn)

    // The page: laid out at a whole number of pixels, shown at our scale.
    if (sheet.current && frame.current) {
      sheet.current.style.width = `${w * at.scale}px`
      const whole = `${Math.round(w)}px`
      if (frame.current.style.width !== whole) frame.current.style.width = whole
    }
    const svg = tape.current
    if (svg) {
      svg.querySelectorAll<SVGPathElement>('[data-band]').forEach((path, i) => path.setAttribute('d', d.bands[i]))
      svg.querySelectorAll<SVGGElement>('[data-mark]').forEach((g, i) => {
        g.style.visibility = d.marks[i] ? '' : 'hidden'
        if (d.marks[i]) g.setAttribute('transform', d.marks[i])
      })
      svg.querySelector('[data-hook]')!.setAttribute('transform', d.hook)
    }

    const end = at.page + w * at.scale
    if (hook.current) hook.current.style.transform = `translateX(${end}px)`
    if (body.current) body.current.style.transform = Math.abs(s.lean.x) < 0.01 ? '' : `translateX(${f(s.lean.x * 0.7)}px) rotate(${f(s.lean.x)}deg)`

    const value = Math.round(clamp(s.w, MIN, at.max))
    if (digits.current && digits.current.textContent !== `${value}`) digits.current.textContent = `${value}`
    const name = STOPS[value]
    if (word.current) word.current.textContent = name?.split(' ').at(-1) ?? 'px'
    if (hook.current && s.mode !== 'home') {
      hook.current.setAttribute('aria-valuenow', `${value}`)
      hook.current.setAttribute('aria-valuetext', `${value} pixels${name ? `, ${name}` : ''}`)
      if (value !== s.told) live.current.onValueChange?.((s.told = value))
    }
    root.current?.setAttribute('data-mode', s.mode)
  }, [s])

  const { run } = useFrames((dt) => {
    s.used = true
    const { at } = live.current
    const less = lessMotion()
    if (s.mode === 'glide') {
      // Leaves the hand at the hand's speed.
      const go = { x: s.w * at.scale, v: s.v, to: s.to * at.scale, rest: 0.08 }
      if (less || !advance(go, dt, SLIDE)) {
        s.w = s.to
        s.v = 0
        s.mode = 'still'
      } else {
        s.w = go.x / at.scale
        s.v = go.v
      }
    } else if (s.mode === 'home') {
      if (less) {
        s.w = MIN
        s.v = 0
        s.mode = 'still'
        sheet.current?.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: ANSWER, easing: EASE })
      } else {
        for (let left = dt; left > 0; left -= 1 / 240) {
          const h = Math.min(left, 1 / 240)
          s.v = Math.max(-TOP_SPEED, s.v - PULL * h)
          s.w += (s.v * h) / at.scale
          if (s.w <= MIN) {
            // It lands: the case takes the blow, the hook jumps back out a little.
            const hit = -s.v
            s.w = MIN
            s.lean.v -= Math.min(150, hit * 0.075)
            s.wave = Math.max(s.wave, Math.min(3, hit / 500))
            s.v = Math.min(hit, 2300) * REBOUND
            if (s.v < 60) {
              s.v = 0
              s.mode = 'still'
              break
            }
          }
        }
      }
    }

    // Steel: it hangs when nobody pulls, goes straight when somebody does.
    const taut = s.mode === 'home' ? 0.2 : s.mode === 'held' ? 0.45 : 1
    s.sag.to = droop(s.w, at) * taut
    const shiver = s.mode === 'home' ? Math.min(3.4, Math.abs(s.v) / 420) : 0
    s.wave += (shiver - s.wave) * (1 - Math.exp(-dt / (shiver ? 0.05 : 0.11)))
    s.turn -= dt * 46
    s.lean.to = s.mode === 'held' ? clamp(s.v / 420, -1.2, 2.6) : 0
    if (s.mode === 'held') s.v *= Math.exp(-dt / 0.09)
    let moving = s.mode === 'home' || s.mode === 'glide' || s.wave > 0.05
    if (less) {
      jump(s.sag)
      jump(s.lean)
      s.wave = 0
      moving = false
    } else {
      if (advance(s.sag, dt, REAL.steel)) moving = true
      if (advance(s.lean, dt, REAL.steel)) moving = true
    }
    if (!moving) s.wave = 0
    draw()
    // The case was pressed and the slider isn't the one in focus: say where the tape stopped.
    if (s.pressed && s.mode === 'still') {
      s.pressed = false
      if (news.current) news.current.textContent = `${Math.round(s.w)} pixels`
    }
    return moving || (s.mode === 'held' && Math.abs(s.v) > 1)
  })

  const settle = (to: number) => {
    s.to = to
    s.mode = 'glide'
    run()
  }
  const home = () => {
    if (s.w <= MIN && s.mode === 'still') {
      // Already in: the case only knocks.
      if (!lessMotion()) s.lean.v = -26
    } else {
      if (s.mode !== 'home') s.v = Math.min(RELEASE, s.v)
      s.mode = 'home'
    }
    run()
  }

  // Our own room decides the layout.
  useLayoutEffect(() => {
    const el = root.current!
    const read = () => setWidth(el.clientWidth || 940)
    read()
    const seen = new ResizeObserver(read)
    seen.observe(el)
    return () => seen.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (s.mode === 'glide') s.mode = 'still'
    s.w = s.used ? clamp(s.w, MIN, at.max) : start
    if (!s.used) s.told = start
    s.sag.x = s.sag.to = droop(s.w, at)
    draw()
  }, [at, draw, s, start])

  // The page comes when it's nearly in view, once.
  useEffect(() => {
    const el = frame.current!
    let gone = false
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen.disconnect()
        html().then((text) => {
          // A second page is heavy to read: it waits for a moment when nothing moves. Safari has no requestIdleCallback.
          const soon = window.requestIdleCallback ?? ((then: () => void) => setTimeout(then, 300))
          soon(() => {
            if (gone) return
            el.onload = () => el.setAttribute('data-ready', '')
            el.srcdoc = still(text)
          })
        }, () => {})
      },
      { rootMargin: '400px' },
    )
    // Its row, not itself: a closed drawer hides the frame, and its page would only come in the middle of the opening.
    seen.observe(el.closest('.pull-tab__item') ?? el)
    return () => {
      gone = true
      seen.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The pull. The hook, the blade and the edge of the page are all good places to hold.
  const hand = useRef<{ id: number; from: number; past: { x: number; t: number }[] } | null>(null)

  function grab(e: PointerEvent<HTMLElement>) {
    if (e.button !== 0 || hand.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    // Caught where it is, even halfway home.
    s.mode = 'held'
    s.v = 0
    const at = live.current.at
    hand.current = { id: e.pointerId, from: e.clientX - unclick(s.w * at.scale, at), past: [{ x: e.clientX, t: e.timeStamp }] }
    run()
  }
  function pull(e: PointerEvent<HTMLElement>) {
    const h = hand.current
    if (!h || h.id !== e.pointerId) return
    const { at } = live.current
    s.w = click(e.clientX - h.from, at) / at.scale
    h.past.push({ x: e.clientX, t: e.timeStamp })
    while (h.past.length > 2 && e.timeStamp - h.past[0].t > 80) h.past.shift()
    s.v = speed(h.past)
    run()
  }
  function letGo(e: PointerEvent<HTMLElement>) {
    const h = hand.current
    if (!h || h.id !== e.pointerId) return
    hand.current = null
    const { at } = live.current
    // A hand that stopped before letting go isn't throwing anything.
    const v = e.type === 'pointercancel' || e.timeStamp - h.past.at(-1)!.t > 60 ? 0 : speed(h.past)
    s.v = v
    if (v < HOME_FLICK) return home()
    const landing = s.w + (v * 0.09) / at.scale
    const near = stopsOf(at).find((stop) => Math.abs(stop - landing) * at.scale < (Math.abs(v) > 100 ? 18 : 3))
    settle(clamp(near ?? Math.round(landing), MIN, at.max))
  }
  const holds = { onPointerDown: grab, onPointerMove: pull, onPointerUp: letGo, onPointerCancel: letGo }

  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const { at } = live.current
    const now = Math.round(clamp(s.mode === 'glide' ? s.to : s.w, MIN, at.max))
    const step = e.shiftKey ? 1 : 10
    const stops = stopsOf(at)
    const to = {
      ArrowRight: now + step, ArrowUp: now + step, ArrowLeft: now - step, ArrowDown: now - step,
      PageUp: stops.find((x) => x > now) ?? at.max, PageDown: stops.findLast((x) => x < now) ?? MIN,
      Home: MIN, End: at.max,
    }[e.key]
    if (to == null) return
    e.preventDefault()
    // At once: a key is pressed often. Only the steel keeps moving.
    s.w = clamp(to, MIN, at.max)
    s.v = 0
    s.mode = 'still'
    run()
  }

  // The case: a press lets the tape go home. Pressed again on the way, it brakes.
  const braked = useRef(false)

  const { narrow, thick } = at
  const box = { left: at.case.x, top: at.case.y, width: at.size, height: at.size }
  const stops = stopsOf(at)

  return (
    <div {...rest} ref={root} className={['tape-measure', className].filter(Boolean).join(' ')} data-small={at.step > 10 || undefined} data-mode="still" >
      {/* Pencil lines on the drawer, at the sizes everybody tests. */}
      {stops.slice(narrow ? 2 : 1).map((stop, i, all) => (
        <span key={stop} className="tape-measure__line" data-left={narrow || stop === at.max || undefined} aria-hidden="true" style={{ left: at.page + stop * at.scale, top: at.tape }}>
          {/* On a very small screen the page before it lies over its name. */}
          {(!i || (stop - all[i - 1]) * at.scale > 48) && <span>{STOPS[stop].split(' ').at(-1)}</span>}
        </span>
      ))}

      <div ref={sheet} className="tape-measure__page" aria-hidden="true" style={{ left: at.page, top: at.tape, width: start * at.scale }}>
        <iframe ref={frame} title="this page, at another width" inert tabIndex={-1} sandbox="allow-same-origin" scrolling="no" style={{ width: start, height: (at.height - at.tape - 9) / at.scale, transform: `scale(${at.scale})` }} />
      </div>

      <svg ref={tape} className="tape-measure__tape" width={at.width} height={at.height} aria-hidden="true">
        <path data-band="" className="tape-measure__solid" d={first.bands[0]} />
        <path data-band="" className="tape-measure__lit" d={first.bands[1]} />
        <path data-band="" className="tape-measure__shade" d={first.bands[2]} />
        <path data-band="" className="tape-measure__ticks" d={first.bands[3]} />
        {marks.map(({ value, stop }, i) => (
          <g key={value} data-mark="" data-stop={stop || undefined} transform={first.marks[i] || undefined} style={{ visibility: first.marks[i] ? undefined : 'hidden' }}>
            {stop && <rect y={-thick / 2} width={(value > 999 ? 32 : 26) * (at.step > 10 ? 0.83 : 1)} height={thick} />}
            <text x={at.step > 10 ? 2.5 : 3.5} y={stop ? 4 : 2.5}>{value}</text>
          </g>
        ))}
        <g data-hook="" transform={first.hook}>
          <g className="tape-measure__hook">
            <path className="tape-measure__iron" d={`M-13 ${-thick / 2 - 1.5}H5Q6.5 ${-thick / 2 - 1.5} 6.5 ${-thick / 2}V${thick / 2 + 15}H1V${thick / 2 + 1.5}H-13Z`} />
            <path className="tape-measure__iron-lit" d={`M-13 ${-thick / 2 - 1.5}H5Q6.5 ${-thick / 2 - 1.5} 6.5 ${-thick / 2}V${-thick / 2 + 1}H-13Z`} />
            <circle className="tape-measure__rivet" cx="-7" cy={-thick * 0.17} r="1.6" />
            <circle className="tape-measure__rivet" cx="-7" cy={thick * 0.25} r="1.6" />
          </g>
        </g>
      </svg>

      <div className="tape-measure__track" {...holds} aria-hidden="true" style={{ left: at.mouth, top: at.tape - 24, height: 48 }} />
      <div
        ref={hook}
        className="tape-measure__handle"
        {...holds}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-orientation="horizontal"
        aria-valuemin={MIN}
        aria-valuemax={at.max}
        aria-valuenow={start}
        aria-valuetext={`${start} pixels`}
        onKeyDown={keys}
        style={{ top: at.tape - 26, height: at.height - at.tape + 26, transform: `translateX(${at.page + start * at.scale}px)` }}
      />

      <button
        ref={body}
        type="button"
        className="tape-measure__case"
        aria-label="let the tape go back in"
        style={box}
        onPointerDown={() => {
          braked.current = s.mode === 'home' && s.v < 0
          if (braked.current) settle(clamp(Math.round(s.w), MIN, at.max))
        }}
        onClick={() => {
          s.pressed = true
          if (news.current) news.current.textContent = ''
          if (braked.current) run()
          else home()
          braked.current = false
        }}
      >
        <svg viewBox="0 0 118 118" aria-hidden="true">
          <defs>
            <clipPath id={clip}><path d={BACK} /></clipPath>
          </defs>
          <g className="tape-measure__lock">
            <path className="tape-measure__iron" d="M74 -5H98V8H74Z" />
            <path className="tape-measure__iron-lit" d="M74 -5H98V-2.5H74Z" />
          </g>
          {/* The mouth the blade comes out of. */}
          <g transform={`translate(0 ${narrow ? 77 : 4})`}>
            <path className="tape-measure__iron" d="M100 0H116.5Q118 0 118 1.5V35.5Q118 37 116.5 37H100Z" />
            <path className="tape-measure__iron-lit" d="M100 0H116.5Q118 0 118 1.5V2.5H100Z" />
          </g>
          {/* Round at the back, where the tape is wound, straight at the front and lit from above. */}
          <path className="tape-measure__deep" d={BACK} transform="translate(0 5)" />
          <path className="tape-measure__soft" d={BACK} />
          <g clipPath={`url(#${clip})`}>
            <path className="tape-measure__body" d={BACK} transform="translate(0 2.5)" />
            <path className="tape-measure__deep" d="M103 0H105.5V120H103Z" />
          </g>
          <circle className="tape-measure__deep" cx="53" cy="56" r="42" />
          <circle className="tape-measure__label" cx="53" cy="57.5" r="40.5" />
          <text ref={digits} className="tape-measure__digits" x="53" y="64" textAnchor="middle">{start}</text>
          <text ref={word} className="tape-measure__word" x="53" y="79" textAnchor="middle">{STOPS[start]?.split(' ').at(-1) ?? 'px'}</text>
        </svg>
      </button>
      <span ref={news} className="tape-measure__news" role="status" />
    </div>
  )
}

/** The common sizes this tape is long enough for. */
const stopsOf = (at: Layout) => Object.keys(STOPS).map(Number).filter((x) => x <= at.max && (at.narrow || x !== 1024))

/** Numbers printed on the blade: every hundred, and the common sizes in red. */
function print(at: Layout) {
  const stops = stopsOf(at)
  const wide = 30 / at.scale
  const hundreds = Array.from({ length: Math.floor(at.max / 100) }, (_, i) => (i + 1) * 100).filter((v) => v > at.lead && !stops.some((x) => Math.abs(x - v) < wide))
  return [...hundreds.map((value) => ({ value, stop: false })), ...stops.map((value) => ({ value, stop: true }))]
}

/** The blade: a ribbon along a curve. It hangs between its two ends, and shivers when it runs. */
function drawTape(at: Layout, marks: ReturnType<typeof print>, w: number, sag: number, wave = 0, turn = 0) {
  const { scale, thick, tape: y } = at
  const half = thick / 2
  const end = at.page + w * scale
  // It starts a little inside the case.
  const from = at.mouth - 12
  const line = (x: number) => {
    const u = clamp((x - at.mouth) / (end - at.mouth), 0, 1)
    return y + sag * 4 * u * (1 - u) + wave * Math.sin((end - x) / 21 + turn) * Math.sin(Math.PI * u)
  }
  const n = Math.max(6, Math.ceil((end - from) / 14))
  const xs = Array.from({ length: n + 1 }, (_, i) => from + ((end - from) * i) / n)
  const ys = xs.map(line)
  const edge = (off: number) => xs.map((x, i) => `${f(x)} ${f(ys[i] + off)}`)
  const band = (a: number, b: number) => `M${edge(a).join('L')}L${edge(b).reverse().join('L')}Z`

  // Zero is at the hook: what comes out of the case is always the number being read.
  const place = (value: number) => end - (value - at.lead) * scale
  let ticks = ''
  for (let v = Math.ceil((at.lead + 12 / scale) / at.step) * at.step; place(v) > from; v += at.step) {
    const x = place(v)
    const tall = v % 100 === 0 ? 1 : v % 50 === 0 ? 0.42 : 0.24
    ticks += `M${f(x)} ${f(line(x) + half)}v${f(-thick * tall)}`
  }
  return {
    bands: [band(-half, half), band(-half, -half + thick * 0.16), band(half - thick * 0.12, half), ticks],
    marks: marks.map(({ value, stop }) => {
      const x = place(value)
      return x > from && x < end - (stop ? 21 : 34) ? `translate(${f(x)} ${f(line(x + 12))}) rotate(${f(((line(x + 22) - line(x + 2)) / 20) * 57.3)})` : ''
    }),
    hook: `translate(${f(end)} ${y})`,
  }
}

/** How far the middle of the blade hangs: steel holds itself for a while, then gives. */
const droop = (w: number, at: Layout) => (at.narrow ? 7 : 13) * Math.max(0, (w - MIN) / (at.max - MIN)) ** 1.5

/** From the hand to the hook, in screen pixels: sticky around the common sizes, stiff past both ends. */
function click(x: number, at: Layout) {
  const low = MIN * at.scale
  const high = at.max * at.scale
  if (x < low) return low - stiff(low - x)
  if (x > high) return high + stiff(x - high)
  for (const stop of stopsOf(at)) {
    const d = x - stop * at.scale
    if (Math.abs(d) < CLICK) return stop * at.scale + (d * Math.abs(d)) / CLICK
  }
  return x
}
/** The other way round, so the tape never jumps when it's taken. */
function unclick(x: number, at: Layout) {
  for (const stop of stopsOf(at)) {
    const d = x - stop * at.scale
    if (Math.abs(d) < CLICK) return stop * at.scale + Math.sign(d) * Math.sqrt(Math.abs(d) * CLICK)
  }
  return x
}
const stiff = (over: number) => (over * 40 * 0.4) / (40 + 0.4 * over)

function speed(past: { x: number; t: number }[]) {
  const a = past[0]
  const b = past[past.length - 1]
  return b.t > a.t ? ((b.x - a.x) / (b.t - a.t)) * 1000 : 0
}

/** The browser has just read it: it comes back from its cache. */
const thisPage = () => fetch(location.pathname + location.search, { cache: 'force-cache' }).then((r) => (r.ok ? r.text() : Promise.reject(r.status)))

/** The same page without anything that runs or loads ahead: a page to look at. */
function still(text: string) {
  const page = new DOMParser().parseFromString(text, 'text/html')
  page.querySelectorAll('script, noscript, iframe, link:not([rel=stylesheet])').forEach((el) => el.remove())
  return '<!doctype html>' + page.documentElement.outerHTML
}

const f = (n: number) => n.toFixed(2)
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
