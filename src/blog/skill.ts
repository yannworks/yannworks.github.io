// The same button, each time made by another agent. The files in skill/ are theirs, word for word. Each one
// lives in a frame, so nothing of this page touches it and nothing of it touches the page.
// Pressing one presses them all: the eye compares the same instant.
import './skill.css'

/** The button inside a frame, once the agent's own script has run. */
const inside = (frame: HTMLIFrameElement) =>
  new Promise<HTMLButtonElement>((done) => {
    const look = () => {
      const page = frame.contentDocument
      const button = page?.readyState === 'complete' && page.querySelector('button')
      if (button) done(button)
      else frame.addEventListener('load', look, { once: true })
    }
    look()
  })

export function skills(root: ParentNode) {
  root.querySelectorAll('.pair').forEach(async (pair) => {
    const buttons = await Promise.all([...pair.querySelectorAll<HTMLIFrameElement>('.skill')].map(inside))
    for (const button of buttons) {
      const others = buttons.filter((other) => other !== button)
      // `data-press` stands for :active, which a script can't give (markdown.ts).
      const hold = (on: boolean) => others.forEach((other) => other.toggleAttribute('data-press', on))
      button.addEventListener('pointerdown', (event) => { if (!event.button) hold(true) })
      button.addEventListener('keydown', ({ key }) => { if (key === ' ') hold(true) })
      for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur']) button.addEventListener(type, () => hold(false))
      // Only a hand's press is passed on, or they'd press each other forever.
      button.addEventListener('click', ({ isTrusted }) => { if (isTrusted) others.forEach((other) => other.click()) })
    }
  })
}
