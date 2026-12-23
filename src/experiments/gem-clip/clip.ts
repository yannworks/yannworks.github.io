// The drawer and the post share the original wire, springs and copy feedback.
import { frames, jump, lessMotion, type Spring } from '../../motion'

const HOLD = 1600

/** How far the clip slides down when it grips, in clip heights. */
const GRIP = 0.34

export const CLIP_INNER = 'M28 70V28a8 8 0 0 0-16 0v52a12 12 0 0 0 24 0'
export const CLIP_OUTER = 'M36 80V20a16 16 0 0 0-32 0v60a16 16 0 0 0 29 9'

export function gemClip(root: HTMLElement) {
  const [back, front] = root.querySelectorAll<HTMLElement>('.gem-clip__clip-body')
  const block = root.querySelector('pre')!
  const note = root.querySelector<HTMLElement>('.gem-clip__note span')!
  const status = root.querySelector<HTMLElement>('[role="status"]')!
  const resting = note.textContent
  const y = spring(0, 0.002) // clip heights
  const spread = spring(1, 0.001)
  const dip = spring(0, 0.02) // pixels
  let seated = true
  let timer = 0
  let press = 0

  function draw() {
    const t = `translateY(${y.x}em) scaleX(${spread.x})`
    back.style.transform = front.style.transform = t
    block.style.transform = dip.x ? `translateY(${dip.x}px)` : ''
  }

  const { run, stop } = frames((dt) => {
    let moving = false
    for (const s of [y, spread, dip]) if (advance(s, Math.min(dt, 1 / 30))) moving = true
    if (!seated && y.x >= GRIP * 0.9) {
      // The wire rings as it closes, and the edge of the paper gives.
      seated = true
      aim(spread, 1, 0.16, 0.42)
      dip.v = 70
    }
    draw()
    return moving || !seated
  })

  function grip(on: boolean, keyboard: boolean) {
    seated = true
    if (keyboard || lessMotion()) {
      stop()
      jump(y, on ? GRIP : 0)
      jump(spread, 1)
      jump(dip, 0)
      draw()
      return
    }
    if (on) {
      // A new press during release keeps the velocity of all three springs.
      seated = false
      aim(y, GRIP, 0.2)
      aim(spread, 1.14, 0.1)
    } else {
      aim(y, 0, 0.22)
      aim(spread, 1, 0.2)
    }
    run()
  }

  async function copy(value: string, keyboard: boolean) {
    const id = ++press
    root.toggleAttribute('data-instant', keyboard)
    // Count from the press. Another copy during the hold only extends it.
    if (!timer || keyboard || lessMotion()) grip(true, keyboard)
    function flash(ok: boolean) {
      const words = ok ? 'copied' : 'couldn’t copy'
      note.textContent = words
      root.dataset.status = ok ? 'copied' : 'failed'
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        timer = 0
        root.dataset.status = 'idle'
        status.textContent = ''
        if (resting) note.textContent = resting
        grip(false, keyboard)
      }, HOLD)
    }
    flash(true)
    const ok = await writeText(value)
    // A slow reply mustn't change the next press or a clip that's been put away.
    if (id === press) {
      if (!ok) {
        if (!timer) grip(true, keyboard)
        flash(false)
      }
      // Announce the actual result, including consecutive copies of the same text.
      if (timer) status.textContent = note.textContent + (id % 2 ? '' : '\u00a0')
    }
    return ok
  }

  return {
    copy,
    destroy() {
      press++
      clearTimeout(timer)
      stop()
    },
  }
}

/** The new clipboard first, the old command where it isn't allowed. */
export async function writeText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // The async API needs a secure page and focus. The old command still works in many other cases.
    const active = document.activeElement as HTMLElement | null
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.append(area)
    area.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    area.remove()
    active?.focus({ preventScroll: true })
    return ok
  }
}

/* Spring. Damping and response work as in Apple's two-parameter model: damping 1 doesn't overshoot,
   and response is roughly how many seconds it takes to get there. */

type WireSpring = Spring & { damping: number; response: number }

const spring = (x: number, rest: number): WireSpring => ({ x, v: 0, to: x, damping: 1, response: 0.4, rest })

function aim(s: WireSpring, to: number, response: number, damping = 1) {
  s.to = to
  s.response = response
  s.damping = damping
}

/** Returns true while the spring is still moving. */
function advance(s: WireSpring, dt: number) {
  const w = (2 * Math.PI) / s.response
  // Small fixed steps stay stable with a stiff spring, whatever the frame rate.
  for (let left = dt; left > 0; left -= 1 / 240) {
    const h = Math.min(left, 1 / 240)
    s.v += (-w * w * (s.x - s.to) - 2 * s.damping * w * s.v) * h
    s.x += s.v * h
  }
  if (Math.abs(s.x - s.to) < s.rest && Math.abs(s.v) < s.rest * 10) {
    jump(s, s.to)
    return false
  }
  return true
}
