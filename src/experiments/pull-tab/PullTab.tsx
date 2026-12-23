import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { ANSWER, EASE, SLIDE, advance, jump, lessMotion, letGo, spring } from '../../motion'
import { reveal } from '../../glide'
import { useFrames } from '../../useFrames'
import { free, hold } from './hold'
import './PullTab.css'

type Size = 'sm' | 'md' | 'lg'

type CommonProps = Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> & {
  size?: Size
  disabled?: boolean
  /** The level of the heading around each question. */
  headingLevel?: 2 | 3 | 4 | 5 | 6
}

type SingleProps = {
  /** Lets several rows stay open. Without it, opening a row closes the one that was open. */
  multiple?: false
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
}

type MultipleProps = {
  multiple: true
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
}

export type PullTabProps = CommonProps & (SingleProps | MultipleProps)

export type PullTabItemProps = Omit<ComponentProps<'div'>, 'title'> & {
  value: string
  title: ReactNode
  /** Something to press beside the row's name, only while the drawer is open. */
  aside?: ReactNode
  disabled?: boolean
}

type Context = {
  open: string[]
  disabled: boolean
  headingLevel: 2 | 3 | 4 | 5 | 6
  /** Opens or closes a row. `instant` skips the motion (keyboard, find in page). */
  set: (value: string, open: boolean, instant?: boolean) => void
  /** True while a change that must not animate is being applied. */
  instant: RefObject<boolean>
}

const PullTabContext = createContext<Context | null>(null)

const toList = (v: string | string[] | null | undefined) => (v == null ? [] : Array.isArray(v) ? v : [v])

export function PullTab(props: PullTabProps) {
  const {
    multiple = false,
    value,
    defaultValue,
    onValueChange,
    size = 'md',
    disabled = false,
    headingLevel = 3,
    className,
    children,
    ...rest
  } = props as CommonProps & {
    multiple?: boolean
    value?: string | string[] | null
    defaultValue?: string | string[] | null
    onValueChange?: (value: never) => void
  }

  const controlled = value !== undefined
  const [inner, setInner] = useState(() => toList(defaultValue))
  const open = controlled ? toList(value) : inner
  const instant = useRef(false)

  const latest = useRef({ open, controlled, multiple, onValueChange })
  latest.current = { open, controlled, multiple, onValueChange }

  const set = useCallback((item: string, next: boolean, skip = false) => {
    const { open, controlled, multiple, onValueChange } = latest.current
    if (open.includes(item) === next) return
    const list = next ? (multiple ? [...open, item] : [item]) : open.filter((v) => v !== item)
    if (skip) {
      instant.current = true
      requestAnimationFrame(() => (instant.current = false))
    }
    if (!controlled) setInner(list)
    const notify = onValueChange as ((v: string[] | string | null) => void) | undefined
    notify?.(multiple ? list : (list[0] ?? null))
  }, [])

  return (
    <PullTabContext.Provider value={{ open, disabled, headingLevel, set, instant }}>
      <div
        {...rest}
        className={className ? `pull-tab ${className}` : 'pull-tab'}
        data-size={size}
        data-disabled={disabled || undefined}
      >
        {children}
      </div>
    </PullTabContext.Provider>
  )
}

/** A throw faster than this decides by its direction, however short it was, in px/s. */
const THROW = 400
/** Slower, the drawer has to come this far on its way: under that it goes back. */
const FAR = 1 / 3
/** A hand that moved less than this only pressed. */
const PRESSED = 4

/** The further past the bound, the less it follows. */
const rubber = (over: number, limit: number) => (over * limit * 0.55) / (limit + 0.55 * Math.abs(over))

type Phase = 'open' | 'closed' | 'moving'
type Drag = { id: number; y: number; h: number; far: number; tab: boolean; trail: { at: number; t: number }[] }

/* A drawer on good runners. The row is its front and never moves: a handle at its right end opens it, closes
   it, and can be pulled. Once it's open, its lower edge can be pushed back too. */

export function PullTabItem({ value, title, aside, disabled: itemDisabled, children, className, ...rest }: PullTabItemProps) {
  const ctx = useContext(PullTabContext)
  if (!ctx) throw new Error('PullTabItem must be inside a PullTab')
  const { set } = ctx
  const open = ctx.open.includes(value)
  const disabled = ctx.disabled || !!itemDisabled
  const Heading = `h${ctx.headingLevel}` as 'h3'

  const id = useId()
  const itemRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const gripRef = useRef<HTMLSpanElement>(null)
  const chevronRef = useRef<SVGPathElement>(null)

  const m = useRef({
    phase: (open ? 'open' : 'closed') as Phase,
    target: open,
    pressed: false,
    /** How many pixels of the drawer are out. */
    h: spring(0, 0.4),
    /** How far the handle followed the hand that pulls it. */
    grip: spring(0, 0.2),
    drag: null as Drag | null,
    /** It was open, and only gets longer: the chevron has nothing new to say. */
    longer: false,
  }).current

  const fullHeight = () => drawerRef.current?.offsetHeight ?? 0

  /** Shows where everything is: the panel grows, the drawer slides out from under the row, and the
      chevron says how far along it is, down to open, up to close, flat halfway. */
  const apply = useCallback((H: number) => {
    const panel = panelRef.current
    const drawer = drawerRef.current
    if (!panel || !drawer) return
    const h = Math.max(0, m.h.x)
    panel.style.height = `${h}px`
    drawer.style.transform = `translateY(${h - H}px)`
    if (gripRef.current) gripRef.current.style.transform = m.grip.x ? `translateY(${m.grip.x}px)` : ''
    if (chevronRef.current) chevronRef.current.style.transform = `scaleY(${1 - 2 * (m.longer ? 1 : Math.min(1, h / (H || 1)))})`
    itemRef.current?.toggleAttribute('data-visible', h > 0.5)
  }, [m])

  const settle = useCallback(
    (isOpen: boolean) => {
      const panel = panelRef.current
      const drawer = drawerRef.current
      if (!panel || !drawer) return
      m.phase = isOpen ? 'open' : 'closed'
      m.longer = false
      jump(m.h, isOpen ? drawer.offsetHeight : 0)
      jump(m.grip, 0)
      panel.style.height = isOpen ? '' : '0px'
      // Find in page can still reach a closed answer, and opens it.
      if (isOpen) panel.removeAttribute('hidden')
      else panel.setAttribute('hidden', 'until-found')
      for (const el of [drawer, gripRef.current, chevronRef.current]) if (el) el.style.transform = ''
      itemRef.current?.toggleAttribute('data-visible', isOpen)
      free(m)
    },
    [m],
  )

  const { run, stop } = useFrames((dt) => {
    if (m.phase !== 'moving' || m.drag) return false
    const H = fullHeight()
    m.h.to = m.target ? H : 0
    const moving = [advance(m.h, dt, SLIDE), advance(m.grip, dt, SLIDE)].some(Boolean)
    if (moving) apply(H)
    else settle(m.target)
    return moving
  })

  /** Starts moving from wherever the drawer is now. */
  const begin = useCallback(() => {
    if (m.phase === 'moving') return
    panelRef.current?.removeAttribute('hidden')
    const H = fullHeight()
    jump(m.h, m.phase === 'open' ? H : 0)
    m.phase = 'moving'
    // Now, or the handle would say for one picture that it's already there.
    apply(H)
  }, [m, apply])

  /* Open and close */

  const mounted = useRef(false)
  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      if (!open) settle(false)
      // From now on heights are set here, not by a stylesheet for the time before the script.
      else {
        panelRef.current?.setAttribute('style', '')
        jump(m.h, fullHeight())
      }
      return
    }
    m.target = open
    if (!open) m.longer = false
    const pressed = m.pressed
    m.pressed = false
    const instant = ctx.instant.current
    if (instant || lessMotion()) {
      // Nothing in it has to arrive either.
      itemRef.current?.setAttribute('data-at-once', '')
      stop()
      hold(m, open ? 0 : m.phase === 'open' ? fullHeight() : m.h.x)
      settle(open)
      if (pressed && open) reveal(itemRef.current!, true)
      if (!instant && open) drawerRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ANSWER, easing: EASE })
      return
    }
    begin()
    // The page is about to get shorter: it doesn't slide under the hand.
    hold(m, open ? 0 : m.h.x)
    run()
    if (pressed && open) reveal(itemRef.current!)
    // Only a change of `open` starts the motion.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // What's in it can come late, or change size: the drawer goes to its new length by the same movement.
  useEffect(() => {
    const drawer = drawerRef.current!
    let width = drawer.offsetWidth
    const grown = new ResizeObserver(() => {
      if (m.phase !== 'open') return
      const [w, from, to] = [width, m.h.x, drawer.offsetHeight]
      width = drawer.offsetWidth
      // The window changed, not the drawer.
      if (w !== width || !from || Math.abs(to - from) < 1 || lessMotion()) return jump(m.h, to)
      hold(m, Math.max(0, from - to))
      m.phase = 'moving'
      m.longer = true
      apply(to)
      run()
    })
    grown.observe(drawer)
    return () => {
      grown.disconnect()
      free(m)
    }
  }, [m, apply, run])

  // Find in page opens the row that holds the match.
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const onMatch = () => set(value, true, true)
    panel.addEventListener('beforematch', onMatch)
    return () => panel.removeEventListener('beforematch', onMatch)
  }, [set, value])

  /* The row */

  // Only a press brings the drawer into view. A pull stays under the hand.
  const press = (instant = false) => {
    m.pressed = true
    set(value, !open, instant)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const root = itemRef.current?.closest('.pull-tab')
    if (!root) return
    const rows = [...root.querySelectorAll<HTMLButtonElement>('.pull-tab__trigger')].filter(
      (b) => !b.disabled && b.closest('.pull-tab') === root,
    )
    const i = rows.indexOf(e.currentTarget)
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? rows.length - 1
          : (i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length
    e.preventDefault()
    rows[next]?.focus()
  }

  /* The hand: a mouse, a pen or a finger, on the handle or on the edge of an open drawer. The page doesn't
     scroll from these two, and from everywhere else it does. */

  const take = (e: PointerEvent<HTMLElement>) => {
    if (disabled || e.button !== 0 || m.drag) return
    e.preventDefault()
    try {
      // Keeps the drag going when the pointer leaves the handle.
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // The pointer is already gone; the drag still works while it stays on the handle.
    }
    // Caught where it is, even halfway.
    stop()
    begin()
    // It can go all the way up.
    hold(m, m.h.x)
    m.h.v = m.grip.v = 0
    m.longer = false
    m.drag = { id: e.pointerId, y: e.clientY, h: m.h.x, far: 0, tab: !e.currentTarget.dataset.edge, trail: [{ at: e.clientY, t: e.timeStamp }] }
    itemRef.current?.setAttribute('data-held', '')
  }

  const pull = (e: PointerEvent<HTMLElement>) => {
    const drag = m.drag
    if (!drag || drag.id !== e.pointerId) return
    const dy = e.clientY - drag.y
    drag.far = Math.max(drag.far, Math.abs(dy))
    // What's in it comes out with the hand: it was seen, it doesn't arrive a second time.
    if (drag.far >= PRESSED) itemRef.current?.setAttribute('data-at-once', '')
    drag.trail.push({ at: e.clientY, t: e.timeStamp })
    if (drag.trail.length > 12) drag.trail.shift()
    const H = fullHeight()
    const h = Math.max(0, drag.h + dy)
    m.h.x = h > H ? H + rubber(h - H, 80) : h
    // The handle goes with the hand as long as there's a drawer under it. Pushed up, it stays with its row.
    if (drag.tab) m.grip.x = dy > 0 ? Math.max(0, m.h.x - drag.h) : rubber(dy, 6)
    apply(H)
  }

  const release = (e: PointerEvent<HTMLElement>) => {
    const drag = m.drag
    if (!drag || drag.id !== e.pointerId) return
    m.drag = null
    itemRef.current?.removeAttribute('data-held')
    const lost = e.type === 'pointercancel'
    if (!lost && drag.far < PRESSED) return press()
    // Where it goes: a throw says it, or how far it came.
    const H = fullHeight()
    const v = lost ? 0 : letGo(drag.trail, e.timeStamp)
    const out = m.h.x / (H || 1)
    const next = Math.abs(v) > THROW ? v > 0 : out > (drag.h > H / 2 ? 1 - FAR : FAR)
    m.target = next
    if (next !== open) set(value, next)
    if (lessMotion()) return settle(next)
    // It leaves at the hand's speed. A harder throw is braked by its runners: it arrives, it doesn't bang.
    const most = ((2 * Math.PI) / SLIDE.response) * Math.abs((next ? H : 0) - m.h.x)
    m.h.v = m.h.x > H ? 0 : Math.max(-most, Math.min(most, v))
    run()
  }

  const hand = { onPointerDown: take, onPointerMove: pull, onPointerUp: release, onPointerCancel: release }

  return (
    <div
      {...rest}
      ref={itemRef}
      className={className ? `pull-tab__item ${className}` : 'pull-tab__item'}
      data-state={open ? 'open' : 'closed'}
      data-disabled={disabled || undefined}
      // The page may have opened another drawer than the server did, before this script came (src/home/drawers.ts).
      suppressHydrationWarning
    >
      <div className="pull-tab__front">
        <Heading className="pull-tab__heading">
          <button
            type="button"
            id={`${id}-trigger`}
            className="pull-tab__trigger"
            aria-expanded={open}
            aria-controls={`${id}-panel`}
            disabled={disabled}
            suppressHydrationWarning
            // A click from the keyboard has no pointer behind it (detail 0), so it doesn't animate.
            onClick={(e) => press(e.detail === 0)}
            onKeyDown={onKeyDown}
          >
            {title}
          </button>
        </Heading>
        {aside && <div className="pull-tab__aside">{aside}</div>}
        {/* The row says all of this to a screen reader. */}
        <div className="pull-tab__tab" aria-hidden="true" {...hand}>
          <span ref={gripRef} className="pull-tab__grip">
            <svg viewBox="0 0 16 16" width="16" height="16">
              <path ref={chevronRef} d="M3.5 6 8 10.5 12.5 6" />
            </svg>
          </span>
        </div>
      </div>
      <div ref={panelRef} id={`${id}-panel`} className="pull-tab__panel" role="region" aria-labelledby={`${id}-trigger`} suppressHydrationWarning>
        <div ref={drawerRef} className="pull-tab__drawer">
          {children}
          <div className="pull-tab__edge" data-edge="true" aria-hidden="true" {...hand} />
        </div>
      </div>
    </div>
  )
}
