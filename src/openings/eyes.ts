/** The eyes of the sentence's button, for the openings.
      eyes(button).look(x, y)   the pupils look at a point of the window
      eyes(button).lid(name)    closed, rest, squint, open */
export function eyes(button: HTMLElement) {
  const pupils = [...button.querySelectorAll<HTMLElement>('.snooze-button__pupil')]
  return {
    lid(name: 'closed' | 'rest' | 'squint' | 'open') {
      button.dataset.lid = name
    },
    look(x: number, y: number) {
      for (const pupil of pupils) {
        const ball = pupil.closest('.snooze-button__ball')!.getBoundingClientRect()
        const dx = x - ball.left - ball.width / 2
        const dy = y - ball.top - ball.height / 2
        const far = Math.hypot(dx, dy) || 1
        const k = Math.min(1, far / 60) * 62
        pupil.style.transform = `translate(${(dx / far) * k}%, ${(dy / far) * k}%)`
      }
    },
  }
}
