import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'
import { CLIP_INNER, CLIP_OUTER, gemClip } from './clip'
import './GemClip.css'

export type GemClipProps = {
  /** The text that lands on the clipboard. */
  value: string
  size?: 'sm' | 'md' | 'lg'
  /** What is shown, when it differs from `value`. */
  children?: ReactNode
  /** Names the value for screen readers. */
  label?: string
  disabled?: boolean
  onCopy?: (value: string) => void
} & Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onCopy'>

/* A paper clip waits on the top edge of the block, and grips it when you copy. */

export function GemClip({ value, size = 'md', children, label, disabled, onCopy, className, ...rest }: GemClipProps) {
  const root = useRef<HTMLDivElement>(null)
  const clip = useRef<ReturnType<typeof gemClip>>(null)
  useEffect(() => {
    clip.current = gemClip(root.current!)
    return () => clip.current?.destroy()
  }, [])

  return (
    <div
      {...rest}
      ref={root}
      className={['gem-clip', className].filter(Boolean).join(' ')}
      data-size={size}
      data-status="idle"
      data-disabled={disabled || undefined}
    >
      {/* Two drawings of the same clip: the whole wire behind the block, the outer loop in front.
          Where they overlap the block, the inner loop is hidden, so the block sits inside the clip. */}
      <span className="gem-clip__clip gem-clip__clip--back" aria-hidden="true">
        <span className="gem-clip__clip-body">
          <ClipDrawing />
        </span>
      </span>
      <pre className="gem-clip__block">
        <code>{children ?? value}</code>
      </pre>
      <button
        type="button"
        className="gem-clip__clip gem-clip__clip--front"
        disabled={disabled}
        aria-label={`copy ${label ?? value}`}
        onKeyDown={(e) => {
          if (e.repeat && e.key === 'Enter') e.preventDefault()
        }}
        onClick={async (e) => {
          if (await clip.current?.copy(value, e.detail === 0)) onCopy?.(value)
        }}
      >
        <span className="gem-clip__clip-body">
          <ClipDrawing outerOnly />
        </span>
      </button>
      <span className="gem-clip__note" aria-hidden="true">
        <span />
      </span>
      <span className="gem-clip__sr" role="status" />
    </div>
  )
}

function ClipDrawing({ outerOnly }: { outerOnly?: boolean }) {
  return (
    <svg viewBox="0 0 40 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {!outerOnly && <path d={CLIP_INNER} vectorEffect="non-scaling-stroke" />}
      <path d={CLIP_OUTER} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
