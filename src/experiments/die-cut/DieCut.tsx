import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type SVGProps,
} from 'react'
import { ANSWER, EASE, HAND, REAL, advance, jump, lessMotion, spring, type How, type Spring } from '../../motion'
import { useFrames } from '../../useFrames'
import './DieCut.css'

/* The drawings: one outline as if cut with scissors, one flat color, its darker edge at the bottom
   right, and two eyes that are never the same. `line` is the white die-cut border with a neutral edge,
   `art` the object and its eyes. In `art`, data-eye, data-pupil, data-lid and data-move are the parts
   that can move: DieCut.css has the gestures. */
const cut = (title: string, line: string, art: string) => ({
  title,
  base: `<g stroke-linejoin="round" fill="#fff"><g stroke="#87878d" stroke-width="9" opacity=".4">${line}</g><g stroke="#fff" stroke-width="7">${line}</g></g>`,
  art,
})

const STICKERS = {
  'macbook-air': cut('MacBook Air', '<path d="M8 89L19 89L16 40Q16 34 22 34Q64 32 105 21Q115 19 115 30L107 87L118 86L120 90Q119 97 108 98L24 101Q10 101 8 89Z"/><path d="M10 93L21 93L18 44Q18 38 24 38Q66 36 107 25Q116 23 115 32L107 89L118 86L120 90Q119 97 108 98L24 101Q12 101 10 93Z"/><path d="M8 89L19 89L16 40Q16 34 22 34Q64 32 105 21Q114 19 113 28L105 87L118 86Q117 93 106 94L22 97Q10 97 8 89Z"/>', '<g data-part="art"><path fill="#2636b5" d="M10 93L21 93L18 44Q18 38 24 38Q66 36 107 25Q116 23 115 32L107 89L118 86L120 90Q119 97 108 98L24 101Q12 101 10 93Z"/><path fill="#4155f8" d="M8 89L19 89L16 40Q16 34 22 34Q64 32 105 21Q114 19 113 28L105 87L118 86Q117 93 106 94L22 97Q10 97 8 89Z"/><path fill="#2636b5" d="M18.7 84L105.7 81L105 87L78 88Q77 93 53 92L50 88.5L19 89ZM54 31.1L68 29Q69 34 66 34.6L57 36Q54.5 36 54 31.1Z"/></g><g data-part="eyes"><g data-eye="right"><ellipse fill="white" cx="81" cy="50.5" rx="12.9" ry="14.8"/><ellipse data-pupil fill="#18161B" cx="79.3" cy="52.1" rx="7.2" ry="7.7"/></g><g data-eye="left"><ellipse fill="white" cx="56" cy="54" rx="12.8" ry="12.5"/><ellipse data-pupil fill="#18161B" cx="54.4" cy="55" rx="6.8" ry="7.1"/><path fill="#4155f8" d="M41 40H68L68.6 54L41 49Z"/><g data-lid><path fill="#4155f8" d="M41 40H68L68.6 54L41 49Z"/><path fill="#2636b5" d="M42 46.5Q57 47 69 52L68.6 55L42 49.5Z"/></g></g></g>'),
  mug: cut('Mug', '<path d="M8 23Q35 28 85 30L85 41C107 36 117 45 117 58Q117 84 78 92L75 103C31 109 21 100 16 73ZM84 54L79 81C101 78 111 49 84 54Z"/><path d="M10 27L85 30L87 34L87 45C109 40 119 49 119 62Q119 88 80 96L77 107C33 113 23 104 18 77ZM86 58L81 85C103 82 113 53 86 58Z"/>', '<g data-part="art"><path fill="#c4301a" d="M10 27L85 30L87 34L87 45C109 40 119 49 119 62Q119 88 80 96L77 107C33 113 23 104 18 77ZM86 58L81 85C103 82 113 53 86 58Z"/><path fill="#ff5638" d="M8 23Q35 28 85 30L85 41C107 36 117 45 117 58Q117 84 78 92L75 103C31 109 21 100 16 73ZM84 54L79 81C101 78 111 49 84 54Z"/></g><g data-part="eyes"><g data-eye="left"><ellipse fill="white" cx="34" cy="46" rx="13.3" ry="16.9"/><ellipse data-pupil fill="#18161B" cx="31.5" cy="44.4" rx="3.3" ry="3.8"/></g><g data-eye="right"><ellipse fill="white" cx="58.5" cy="49.5" rx="11.8" ry="14.4"/><ellipse data-pupil fill="#18161B" cx="56.1" cy="48" rx="2.7" ry="3.1"/></g></g>'),
  headphones: cut('Headphones', '<path d="M14 66C8 32 28 10 59 11Q109 13 111 57L98 64L96 55Q89 27 61 27C36 27 25 46 28 61L54 71L45 115Q18 113 12 95Q7 80 14 66Z"/><path d="M16 70C10 36 30 14 61 15Q111 17 113 61L100 68L98 59Q91 31 63 31C38 31 27 50 30 65L54 71L56 75L47 119Q20 117 14 99Q9 84 16 70Z"/><path d="M96 55L111 57C119 69 119 83 112 97Q105 111 75 110L68 66Z"/><path d="M98 59L113 61C121 73 121 87 114 101Q107 115 77 114L75 110L70 70Z"/>', '<g data-part="art"><path fill="#d98200" d="M16 70C10 36 30 14 61 15Q111 17 113 61L100 68L98 59Q91 31 63 31C38 31 27 50 30 65L54 71L56 75L47 119Q20 117 14 99Q9 84 16 70Z"/><path fill="#ffbd0b" d="M14 66C8 32 28 10 59 11Q109 13 111 57L98 64L96 55Q89 27 61 27C36 27 25 46 28 61L54 71L45 115Q18 113 12 95Q7 80 14 66Z"/><g data-move="cup"><path fill="#d98200" d="M98 59L113 61C121 73 121 87 114 101Q107 115 77 114L75 110L70 70Z"/><path fill="#ffbd0b" d="M96 55L111 57C119 69 119 83 112 97Q105 111 75 110L68 66Z"/></g></g><g data-part="eyes"><g data-eye="left"><ellipse fill="white" cx="32" cy="86" rx="13" ry="12.6"/><ellipse data-pupil fill="#18161B" cx="34" cy="87" rx="7.1" ry="7"/><path fill="#ffbd0b" d="M17 70L47 73L46 86L17 76Z"/><g data-lid><path fill="#ffbd0b" d="M17 70L47 73L46 86L17 76Z"/><path fill="#d98200" d="M18 72Q34 75 47 83L46 86L17 76Z"/></g></g><g data-eye="right"><ellipse fill="white" cx="91" cy="82" rx="14.5" ry="13.8"/><ellipse data-pupil fill="#18161B" cx="88" cy="83" rx="7.6" ry="7.8"/><path fill="#ffbd0b" d="M75 67L105 65L107 72L76 83Z"/><g data-lid><path fill="#ffbd0b" d="M75 67L105 65L107 72L76 83Z"/><path fill="#d98200" d="M75 79Q91 70 106 68L107 72L76 83Z"/></g></g></g>'),
  globe: cut('Globe', '<path d="M86 10C119 26 115 77 79 86Q48 96 19 70L12 78Q33 100 66 98L76 106Q54 106 52 116L115 108Q106 99 91 102L82 95C117 84 119 54 116 36Q111 17 95 8Z"/><path d="M86 10L88 14C121 30 117 81 81 90Q50 100 21 74L12 78L14 82Q35 104 68 102L78 110Q56 110 52 116L54 120L117 112L115 108Q108 103 93 106L84 99C119 88 121 58 118 40Q113 21 97 12Z"/><path d="M10 46C9 22 26 9 48 10Q86 11 91 42C95 62 79 84 49 78Q12 75 10 46Z"/><path d="M12 50C11 26 28 13 50 14Q88 15 93 46C97 66 81 88 51 82Q14 79 12 50Z"/>', '<g data-part="art"><path fill="#006e50" d="M86 10L88 14C121 30 117 81 81 90Q50 100 21 74L12 78L14 82Q35 104 68 102L78 110Q56 110 52 116L54 120L117 112L115 108Q108 103 93 106L84 99C119 88 121 58 118 40Q113 21 97 12Z"/><path fill="#00a375" d="M86 10C119 26 115 77 79 86Q48 96 19 70L12 78Q33 100 66 98L76 106Q54 106 52 116L115 108Q106 99 91 102L82 95C117 84 119 54 116 36Q111 17 95 8Z"/><g data-move="ball"><path fill="#006e50" d="M12 50C11 26 28 13 50 14Q88 15 93 46C97 66 81 88 51 82Q14 79 12 50Z"/><path fill="#00a375" d="M10 46C9 22 26 9 48 10Q86 11 91 42C95 62 79 84 49 78Q12 75 10 46Z"/><path fill="#006e50" d="M10 46C9 22 26 9 48 10Q55.6 10.2 61.9 11.6C56 21 46 14 41 23C24 19 19 28 20 44C20 53 36 53 36 59Q22 57 18.9 66.8Q10.9 59.1 10 46ZM81.7 22Q89 29.6 91 42C94.2 58 84.6 75.3 65.3 78.5C74 69 67 62 77 55C87 48 77 43 75 37Q73 30 63 29Q69 23 81.7 22Z"/></g></g><g data-part="eyes"><g data-eye="left"><ellipse fill="white" cx="36" cy="39" rx="12.3" ry="13.6"/><ellipse data-pupil fill="#18161B" cx="31.1" cy="33.6" rx="5.3" ry="5.7"/></g><g data-eye="right"><ellipse fill="white" cx="61" cy="46.5" rx="11.2" ry="12.5"/><ellipse data-pupil fill="#18161B" cx="63.1" cy="51.9" rx="5.6" ry="5.3"/></g></g>'),
  button: cut('Sleepy button', '<path d="M8 82L28 57L101 54L120 79L119 87L96 105L31 107L8 90Z"/><path d="M8 82L26 52L97 49L120 79L96 98L31 100Z"/><path d="M23 44L106 54L105 70C103 97 24 96 23 67Z"/><path d="M23 44C25 14 107 21 106 54C105 83 21 75 23 44Z"/>', '<g data-part="art"><path fill="#999184" d="M8 82L28 57L101 54L120 79L119 87L96 105L31 107L8 90Z"/><path fill="#dcd7ca" d="M8 82L26 52L97 49L120 79L96 98L31 100Z"/><g data-move="cap"><path fill="#5b8014" d="M23 44L106 54L105 70C103 97 24 96 23 67Z"/><path fill="#9ccc2e" d="M23 44C25 14 107 21 106 54C105 83 21 75 23 44Z"/></g></g><g data-part="eyes"><g data-eye="left"><ellipse fill="white" cx="54" cy="46.8" rx="12.8" ry="11"/><ellipse data-pupil fill="#18161B" cx="53.6" cy="51" rx="6" ry="5.8"/><path fill="#9ccc2e" d="M41 35H67V40L41 46Z"/><g data-lid><path fill="#9ccc2e" d="M41 35H67V40L41 46Z"/><path fill="#5b8014" d="M40 44Q53 40 67 40V44Q53 44 40 48Z"/></g></g><g data-eye="right"><ellipse fill="white" cx="81" cy="51" rx="11.8" ry="10.6"/><ellipse data-pupil fill="#18161B" cx="80.6" cy="55.3" rx="5.7" ry="5.6"/><path fill="#9ccc2e" d="M69 40H93V51L69 45Z"/><g data-lid><path fill="#9ccc2e" d="M69 40H93V51L69 45Z"/><path fill="#5b8014" d="M69 44Q84 44 94 50L93 54Q83 49 69 48Z"/></g></g></g>'),
  notebook: cut('Notebook', '<path d="M29 9Q73 8 101 12Q87 44 88 99L19 104Z"/><path d="M29 9L101 12L107 18Q94 62 97 110L21 109L19 104Z"/><path d="M18 25Q15 15 46 21L44 30Q18 32 18 25Z M14 45Q14 36 42 41L41 50Q15 53 14 45Z M11 68Q11 58 40 63L39 71Q12 76 11 68Z M8 91Q7 82 37 84L36 93Q9 99 8 91Z"/>', '<g data-part="art"><g data-move="cover"><path fill="#6322b4" d="M29 9L101 12L107 18Q94 62 97 110L21 109L19 104Z"/><path fill="#9344f6" d="M29 9Q73 8 101 12Q87 44 88 99L19 104Z"/></g><path fill="#6322b4" d="M18 25Q15 15 46 21L44 30Q18 32 18 25Z M14 45Q14 36 42 41L41 50Q15 53 14 45Z M11 68Q11 58 40 63L39 71Q12 76 11 68Z M8 91Q7 82 37 84L36 93Q9 99 8 91Z"/></g><g data-part="eyes"><g data-eye="left"><ellipse fill="white" cx="56" cy="36.5" rx="10.5" ry="13.3"/><ellipse data-pupil fill="#18161B" cx="51.4" cy="36" rx="5.8" ry="6.6"/></g><g data-eye="right"><ellipse fill="white" cx="78" cy="35.6" rx="10.7" ry="12.4"/><ellipse data-pupil fill="#18161B" cx="73.1" cy="36" rx="5.6" ry="6.3"/></g></g>'),
}

export type StickerName = keyof typeof STICKERS

const SIZES = { sm: 48, md: 80, lg: 128 }
type StickerSize = keyof typeof SIZES | number
const stickerPixels = (size: StickerSize) => (typeof size === 'number' ? size : SIZES[size])

const drawing = (name: StickerName) => STICKERS[name].base + STICKERS[name].art

type Vec = { x: number; y: number }

export type DieCutProps = {
  name: StickerName
  /** `sm` 48px, `md` 80px, `lg` 128px, or any number of pixels. Below 48px the white border turns to mush. */
  size?: StickerSize
  /** Without a label the sticker is decoration and screen readers skip it. With one, it is an image with that name. */
  label?: string
  /** Resting angle in degrees. */
  angle?: number
  /** Leans toward the pointer in 3D on hover. */
  tilt?: boolean
  /** Can be picked up, thrown and dropped anywhere inside its parent element. Implies `tilt`. */
  movable?: boolean
  /** No gesture and no look: only the hand moves it. */
  still?: boolean
} & Omit<SVGProps<SVGSVGElement>, 'name' | 'children' | 'dangerouslySetInnerHTML'>

/** How far a hovered sticker leans, in degrees, at its edge. */
const TILT = 12
/** How much a sticker grows when it is picked up. */
const LIFT = 1.1
/** How far around a sticker its eyes notice a hand, in pixels. */
const REACH = 90
/** How far a pupil goes to look at something, in the 128 units of the drawing. */
const LOOK = 4.5

let topLayer = 1

/** Each thing that moves, and how it's moving now. */
type Moved = Spring & { how: How }
const moved = (x: number, rest: number): Moved => ({ ...spring(x, rest), how: HAND })

export function DieCut({ name, size = 'md', label, angle = 0, tilt, movable, still, className, style, ...rest }: DieCutProps) {
  const px = stickerPixels(size)
  const el = useRef<SVGSVGElement>(null)
  const st = useRef({
    x: moved(0, 0.05),
    y: moved(0, 0.05),
    r: moved(angle, 0.01),
    s: moved(1, 0.0005),
    rx: moved(0, 0.01),
    ry: moved(0, 0.01),
    // Where the eyes look, from -1 to 1 each way. 0 is the look they were drawn with.
    gx: moved(0, 0.005),
    gy: moved(0, 0.005),
    eyes: [] as Eye[],
    // On the screen, in a tab you can see, and motion is welcome.
    awake: false,
    near: false,
    // The angle it settles to; each landing nudges it a little.
    rest: angle,
    landing: false,
    hoverBox: null as DOMRect | null,
    drag: null as null | {
      id: number
      start: Vec
      from: Vec
      lo: Vec
      hi: Vec
      moved: boolean
      trail: { x: number; y: number; t: number }[]
    },
  })
  const interactive = tilt || movable

  const place = () => {
    if (el.current && (interactive || angle)) el.current.style.transform = transform()
  }

  const transform = () => {
    const s = st.current
    const lean = s.rx.x || s.ry.x ? ` perspective(${px * 5}px) rotateX(${s.rx.x}deg) rotateY(${s.ry.x}deg)` : ''
    return `translate(${s.x.x}px, ${s.y.x}px)${lean} rotate(${s.r.x}deg) scale(${s.s.x})`
  }

  const { run } = useFrames((dt) => {
    const s = st.current
    let moving = false
    for (const sp of [s.x, s.y, s.r, s.s, s.rx, s.ry, s.gx, s.gy]) if ((sp.x !== sp.to || sp.v) && advance(sp, dt, sp.how)) moving = true
    // It squashes as it lands, not as it leaves the hand.
    if (s.landing && Math.hypot(s.x.to - s.x.x, s.y.to - s.y.x) < 12) {
      s.landing = false
      aim(s.s, 1, REAL.snap)
      moving = true
      look()
    } else if (s.landing) look()
    place()
    for (const eye of s.eyes) eye.turn(s.gx.x, s.gy.x)
    return moving || s.drag !== null
  })

  // A new `angle` from the parent becomes the resting angle.
  useEffect(() => {
    const s = st.current
    s.rest = angle
    jump(s.r, angle)
    place()
  }, [angle])

  /** The eyes go to the hand when it's close, and to where the sticker flies when it's thrown. */
  function look() {
    const s = st.current
    const node = el.current
    if (!node || !s.awake) return
    let to: Vec = { x: 0, y: 0 }
    s.near = false
    if (s.landing) {
      const speed = Math.hypot(s.x.v, s.y.v)
      if (speed > 60) to = { x: s.x.v / speed, y: s.y.v / speed }
    } else if (hand) {
      const box = node.getBoundingClientRect()
      const unit = box.width / 128
      const face = middle(s.eyes)
      const dx = hand.x - (box.left + face.x * unit)
      const dy = hand.y - (box.top + face.y * unit)
      const far = Math.hypot(dx, dy)
      s.near = s.drag !== null || far < box.width / 2 + REACH
      // Right on its nose, it looks straight at you.
      const pull = Math.min(1, far / (24 * unit)) / (far || 1)
      if (s.near) to = { x: dx * pull, y: dy * pull }
    }
    if (s.near) hush(node)
    // The sticker is turned, and its eyes with it.
    const turn = (-s.r.x * Math.PI) / 180
    const x = to.x * Math.cos(turn) - to.y * Math.sin(turn)
    const y = to.x * Math.sin(turn) + to.y * Math.cos(turn)
    if (Math.abs(x - s.gx.to) < 0.02 && Math.abs(y - s.gy.to) < 0.02) return
    aim(s.gx, x, HAND)
    aim(s.gy, y, HAND)
    run()
  }

  // It lives while it can be seen: DieCut.css has the gestures, `Life` below gives the turns.
  const latestLook = useRef(look)
  latestLook.current = look
  useEffect(() => {
    const node = el.current!
    const s = st.current
    s.eyes = [...node.querySelectorAll('[data-eye]')].map(eyeOf)
    if (still) return
    const life: Life = {
      node,
      // In an interface, a small sticker next to a text only moves for a hand.
      moody: px > SIZES.sm,
      last: -Infinity,
      free: () => !s.near && !s.drag && !s.landing,
      look: () => latestLook.current(),
    }
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let seen = false
    const change = () => {
      const awake = seen && !document.hidden && !calm.matches
      if (awake === s.awake) return
      s.awake = awake
      if (awake) return wake(life)
      sleep(life)
      s.near = false
      jump(s.gx, 0)
      jump(s.gy, 0)
      for (const eye of s.eyes) eye.turn(0, 0)
    }
    const watch = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting
        change()
      },
      { threshold: 0.5 },
    )
    watch.observe(node)
    calm.addEventListener('change', change)
    document.addEventListener('visibilitychange', change)
    return () => {
      watch.disconnect()
      calm.removeEventListener('change', change)
      document.removeEventListener('visibilitychange', change)
      seen = false
      change()
    }
  }, [name, px, still])

  /** Where it may go, as translate limits that keep it inside its parent. */
  function limits() {
    const node = el.current!
    const parent = node.parentElement!.getBoundingClientRect()
    const s = st.current
    // Measure the box without the current translate: that is where the layout put it.
    const box = node.getBoundingClientRect()
    const home = { left: box.left - s.x.x, top: box.top - s.y.x, right: box.right - s.x.x, bottom: box.bottom - s.y.x }
    // A few pixels of margin: a new resting angle makes the box a little wider than it was.
    const m = 4
    return {
      lo: { x: parent.left - home.left + m, y: parent.top - home.top + m },
      hi: { x: parent.right - home.right - m, y: parent.bottom - home.bottom - m },
    }
  }

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    rest.onPointerMove?.(e)
    const s = st.current
    const d = s.drag
    if (d && e.pointerId === d.id) {
      const now = performance.now()
      d.trail.push({ x: e.clientX, y: e.clientY, t: now })
      while (d.trail.length > 2 && now - d.trail[0].t > 100) d.trail.shift()
      const dx = e.clientX - d.start.x
      const dy = e.clientY - d.start.y
      if (!d.moved && Math.hypot(dx, dy) < 3) return
      d.moved = true
      // 1:1 with the pointer, resisting past the edges of the parent.
      jump(s.x, resist(d.from.x + dx, d.lo.x, d.hi.x, px))
      jump(s.y, resist(d.from.y + dy, d.lo.y, d.hi.y, px))
      // It leans the way it is moving.
      if (!lessMotion()) aim(s.r, s.rest + clamp(velocity(d.trail).x * 0.012, -14, 14), HAND)
      run()
      return
    }
    // Hover: lean toward the pointer, only with a real mouse.
    if (!interactive || e.pointerType !== 'mouse' || lessMotion()) return
    const b = (s.hoverBox ??= e.currentTarget.getBoundingClientRect())
    const nx = clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1, 1)
    const ny = clamp(((e.clientY - b.top) / b.height) * 2 - 1, -1, 1)
    aim(s.rx, -ny * TILT, HAND)
    aim(s.ry, nx * TILT, HAND)
    run()
  }

  function onPointerLeave(e: PointerEvent<SVGSVGElement>) {
    rest.onPointerLeave?.(e)
    const s = st.current
    s.hoverBox = null
    if (s.drag) return
    aim(s.rx, 0, HAND)
    aim(s.ry, 0, HAND)
    run()
  }

  function onPointerDown(e: PointerEvent<SVGSVGElement>) {
    rest.onPointerDown?.(e)
    if (!movable || e.button !== 0 || st.current.drag) return
    e.preventDefault()
    const s = st.current
    capture(e.currentTarget, e.pointerId)
    e.currentTarget.style.zIndex = String(++topLayer)
    const { lo, hi } = limits()
    s.drag = {
      id: e.pointerId,
      start: { x: e.clientX, y: e.clientY },
      from: { x: s.x.x, y: s.y.x },
      lo,
      hi,
      moved: false,
      trail: [{ x: e.clientX, y: e.clientY, t: performance.now() }],
    }
    s.landing = false
    e.currentTarget.setAttribute('data-held', '')
    hush(e.currentTarget)
    if (!lessMotion()) {
      // It pops into the hand: a quick grow with a little overshoot, and it stops leaning.
      aim(s.s, LIFT, REAL.snap)
      aim(s.rx, 0, HAND)
      aim(s.ry, 0, HAND)
    }
    run()
  }

  function onPointerUp(e: PointerEvent<SVGSVGElement>) {
    rest.onPointerUp?.(e)
    const s = st.current
    const d = s.drag
    if (!d || e.pointerId !== d.id) return
    s.drag = null
    e.currentTarget.removeAttribute('data-held')
    if (lessMotion()) {
      jump(s.x, clamp(s.x.x, d.lo.x, d.hi.x))
      jump(s.y, clamp(s.y.x, d.lo.y, d.hi.y))
      jump(s.s, 1)
      run()
      return
    }
    if (!d.moved) {
      // Only pressed: it pops back down where it was.
      aim(s.s, 1, REAL.snap)
      run()
      return
    }
    // Thrown: it keeps the pointer's speed, slides to where that speed would carry it, and lands.
    const v = velocity(d.trail)
    aim(s.x, clamp(s.x.x + project(v.x), d.lo.x, d.hi.x), REAL.thrown)
    aim(s.y, clamp(s.y.x + project(v.y), d.lo.y, d.hi.y), REAL.thrown)
    s.x.v = v.x
    s.y.v = v.y
    s.rest = angle + Math.round((Math.random() * 2 - 1) * 6)
    aim(s.r, s.rest, REAL.spun)
    s.landing = true
    run()
  }

  function onKeyDown(e: KeyboardEvent<SVGSVGElement>) {
    rest.onKeyDown?.(e)
    if (!movable) return
    const step = e.shiftKey ? 32 : 8
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
    if (!move) return
    e.preventDefault()
    // The keyboard moves it at once, with no animation.
    const s = st.current
    const { lo, hi } = limits()
    jump(s.x, clamp(s.x.x + move[0], lo.x, hi.x))
    jump(s.y, clamp(s.y.x + move[1], lo.y, hi.y))
    e.currentTarget.style.transform = transform()
  }

  const title = STICKERS[name].title
  const a11y = movable
    ? { role: 'img', 'aria-label': label ?? title, 'aria-roledescription': 'movable sticker', tabIndex: 0 }
    : label
      ? { role: 'img', 'aria-label': label }
      : { 'aria-hidden': true as const }

  return (
    <svg
      viewBox="0 0 128 128"
      width={px}
      height={px}
      {...a11y}
      {...rest}
      ref={el}
      className={cx('die-cut', className)}
      data-sticker={name}
      data-movable={movable || undefined}
      style={{ ...style, transform: interactive || angle ? transform() : style?.transform }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerLeave}
      onKeyDown={onKeyDown}
      // The markup is the constant drawing above, never user input.
      dangerouslySetInnerHTML={{ __html: drawing(name) }}
    />
  )
}

/* ───────────── Life ─────────────
   All the stickers of a page share one clock: it gives one of them its turn, that sticker's gesture
   plays once in CSS, then everybody is still for a moment. Between two turns nothing runs, not even
   an animation that waits. Nobody on the screen: no clock either. */

type Life = { node: SVGSVGElement; moody: boolean; last: number; free: () => boolean; look: () => void }

const awake = new Set<Life>()
let hand: Vec | null = null
let clock = 0
let playing: Life | null = null

function wake(life: Life) {
  if (!awake.size) {
    for (const type of EVENTS) window.addEventListener(type, onHand, { passive: true })
    document.documentElement.addEventListener('pointerleave', onHand)
  }
  awake.add(life)
  if (!clock && !playing) nextTurn(1200)
}

function sleep(life: Life) {
  hush(life.node)
  awake.delete(life)
  if (awake.size) return
  clearTimeout(clock)
  clock = 0
  hand = null
  for (const type of EVENTS) window.removeEventListener(type, onHand)
  document.documentElement.removeEventListener('pointerleave', onHand)
}

function nextTurn(wait: number) {
  clock = [...awake].some((life) => life.moody) ? window.setTimeout(turn, wait) : 0
}

async function turn() {
  const now = performance.now()
  // Whoever has waited the longest, and never the same one twice in five seconds.
  const [life] = [...awake]
    .filter((l) => l.moody && l.free() && now - l.last > 5000)
    .sort((a, b) => (a.last === b.last ? Math.random() - 0.5 : a.last - b.last))
  clock = 0
  if (life) {
    playing = life
    life.last = now
    life.node.setAttribute('data-mood', '')
    await Promise.allSettled(gesture(life.node).map((a) => a.finished))
    life.node.removeAttribute('data-mood')
    playing = null
  }
  if (!clock) nextTurn(700 + Math.random() * 900)
}

/** What moves inside the drawing. The sticker itself belongs to the hand, and to the page around it. */
const gesture = (node: SVGSVGElement) =>
  node.getAnimations({ subtree: true }).filter((a) => (a.effect as KeyframeEffect).target !== node)

/** The hand is here: a gesture that was playing gives up, from where it is. */
function hush(node: SVGSVGElement) {
  if (!node.hasAttribute('data-mood')) return
  const parts = gesture(node).map((a) => {
    const part = (a.effect as KeyframeEffect).target!
    const { translate, rotate, scale } = getComputedStyle(part)
    return { part, from: { translate, rotate, scale } }
  })
  node.removeAttribute('data-mood')
  for (const { part, from } of parts) part.animate([from, {}], { duration: ANSWER, easing: EASE })
}

const EVENTS = ['pointermove', 'pointerdown', 'pointerup', 'pointercancel'] as const

function onHand(e: Event) {
  const { type, pointerType, clientX: x, clientY: y } = e as globalThis.PointerEvent
  // A finger that lifts is gone. A mouse stays where it is.
  const gone = type === 'pointerleave' || (pointerType !== 'mouse' && (type === 'pointerup' || type === 'pointercancel'))
  hand = gone ? null : { x, y }
  for (const life of awake) life.look()
}

type Eye = Vec & { turn: (gx: number, gy: number) => void }

function eyeOf(node: Element): Eye {
  const [white, pupil] = node.querySelectorAll('ellipse')
  const [x, y, rx, ry] = oval(white)
  const [px, py, prx, pry] = oval(pupil)
  // The pupil stays inside the white, or as close to its edge as it was drawn.
  const room = { x: rx - prx - 0.6, y: ry - pry - 0.6 }
  const out = (dx: number, dy: number) => Math.hypot(dx / room.x, dy / room.y)
  const edge = Math.max(1, out(px - x, py - y))
  return {
    x,
    y,
    turn(gx, gy) {
      const dx = px - x + gx * LOOK
      const dy = py - y + gy * LOOK
      const k = Math.min(1, edge / (out(dx, dy) || 1))
      pupil.style.transform = gx || gy ? `translate(${dx * k - px + x}px, ${dy * k - py + y}px)` : ''
    },
  }
}

const oval = (e: SVGEllipseElement) => [e.cx, e.cy, e.rx, e.ry].map((v) => v.baseVal.value)

const middle = (eyes: Vec[]): Vec => ({
  x: eyes.reduce((sum, e) => sum + e.x, 0) / (eyes.length || 1),
  y: eyes.reduce((sum, e) => sum + e.y, 0) / (eyes.length || 1),
})

/** Rubber band: inside [lo, hi] the value is unchanged; past it, it moves less the further it goes. */
function resist(v: number, lo: number, hi: number, dimension: number) {
  const band = (over: number) => (over * dimension * 0.55) / (dimension + 0.55 * over)
  if (v < lo) return lo - band(lo - v)
  if (v > hi) return hi + band(v - hi)
  return v
}

function velocity(trail: { x: number; y: number; t: number }[]): Vec {
  if (trail.length < 2) return { x: 0, y: 0 }
  const a = trail[0]
  const b = trail[trail.length - 1]
  const dt = (b.t - a.t) / 1000
  if (dt <= 0) return { x: 0, y: 0 }
  return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt }
}

/** Where a throw would come to rest, with the decay Apple uses for scrolling (0.99 is the snappier rate). */
function project(v: number, rate = 0.99) {
  return ((v / 1000) * rate) / (1 - rate)
}

/** Goes on from where it is, at the speed it has, in another way. */
function aim(s: Moved, to: number, how: How) {
  s.to = to
  s.how = how
}

/** Keeps a drag tracked outside the element. It throws for a pointer that is already gone. */
function capture(el: Element, pointerId: number) {
  try {
    el.setPointerCapture(pointerId)
  } catch {
    // The drag still works while the pointer stays over the element.
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

const cx = (...names: (string | undefined)[]) => names.filter(Boolean).join(' ')
