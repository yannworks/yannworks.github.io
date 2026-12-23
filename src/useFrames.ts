import { useEffect, useRef, useState } from 'react'
import { frames } from './motion'

/** `frames` of motion.ts for a component: `tick` can change at every render, and it stops with it. */
export function useFrames(tick: (dt: number) => boolean) {
  const latest = useRef(tick)
  latest.current = tick
  const [loop] = useState(() => frames((dt) => latest.current(dt)))
  useEffect(() => loop.stop, [loop])
  return loop
}
