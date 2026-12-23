import { lazy, useEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react'
import type { Slug } from '../data/experiments'
import { TapeMeasure } from '../experiments/tape-measure/TapeMeasure'
import { DieCut, type StickerName } from '../experiments/die-cut/DieCut'
import { SnoozeButton } from '../experiments/snooze-button/SnoozeButton'
import './stages.css'

export type StageProps = {
  /** The color the page wears, or null while nobody has picked one. */
  accent: string | null
  onAccent: (hex: string) => void
}

/** Dark letters or light ones on this color? */
export function isPale(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2 > 0.36
}

/** Busy for a moment, then done, then asleep again. The three words share one place, so it keeps its width. */
const words = { idle: 'save changes', loading: 'saving', success: 'saved' }
function Snooze({ accent }: StageProps) {
  const [status, setStatus] = useState<keyof typeof words>('idle')
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  return (
    <SnoozeButton
      className="stage__snooze"
      tone={accent && isPale(accent) ? 'paper' : 'ink'}
      status={status}
      loadingLabel="saving"
      successLabel="saved"
      onClick={() => {
        timers.current.forEach(clearTimeout)
        setStatus('loading')
        timers.current = [
          window.setTimeout(() => setStatus('success'), 1600),
          window.setTimeout(() => setStatus('idle'), 3800),
        ]
      }}
    >
      <span className="stage__words">
        {Object.entries(words).map(([when, word]) => <span key={when} data-now={when === status || undefined}>{word}</span>)}
      </span>
    </SnoozeButton>
  )
}

// Where each sticker rests, from 0 to 1 of the room left on the desk, so none hangs over its
// edge: x, y, and the same on a phone. Then its size next to the others.
const DESK: { name: StickerName; angle: number; at: [number, number, number, number]; size?: number }[] = [
  { name: 'macbook-air', angle: -5, at: [0.02, 0.16, 0, 0], size: 1.14 },
  { name: 'button', angle: 4, at: [0.23, 0.98, 0.42, 1], size: 0.96 },
  { name: 'headphones', angle: 7, at: [0.405, 0.06, 0.52, 0.36] },
  { name: 'mug', angle: -4, at: [0.595, 0.87, 0.03, 0.7], size: 0.98 },
  { name: 'globe', angle: 3, at: [0.74, 0.02, 0.98, 0.01], size: 1.08 },
  { name: 'notebook', angle: 6, at: [0.985, 0.99, 1, 0.94], size: 1.04 },
]
const Stickers = () => (
  <div className="stage__desk">
    {DESK.map(({ name, angle, at: [x, y, px, py], size = 1 }, i) => (
      <DieCut key={name} name={name} size={120} angle={angle} movable style={{ '--x': x, '--y': y, '--px': px, '--py': py, '--k': size, '--turn': i } as CSSProperties} />
    ))}
  </div>
)

// These two come by themselves, after the rest of the page: a drawer opens at its full length, in one movement.
const gemClip = () => import('../experiments/gem-clip/GemClip')
const colorBloom = () => import('../experiments/color-bloom/ColorBloom')
export const fetchStages = () => Promise.allSettled([gemClip(), colorBloom()])

const GemClip = lazy(async () => {
  const { GemClip } = await gemClip()
  return { default: () => <GemClip className="stage__clip" value="git clone https://github.com/yannworks/experiments">git clone <wbr />https://github.com/<wbr />yannworks/experiments</GemClip> }
})

const ColorBloom = lazy(async () => {
  const { ColorBloom } = await colorBloom()
  return {
    default: ({ accent, onAccent }: StageProps) => (
      <div className="stage__wells">
        {/* Twelve empty wells, right where the petals land. */}
        {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--turn': `${i * 30}deg`, '--turn-of': i } as CSSProperties} />)}
        <ColorBloom size="lg" value={accent ?? '#ff5638'} onChange={onAccent} aria-label="color of this page" />
      </div>
    ),
  }
})

export const stages: Record<Slug, ComponentType<StageProps>> = {
  'tape-measure': () => <TapeMeasure />,
  'snooze-button': Snooze,
  'die-cut': Stickers,
  'gem-clip': GemClip,
  'color-bloom': ColorBloom,
}
