// What's under the window when a page is ready waits there, and enters when somebody scrolls to it
// (enter.css). What's already in sight is left alone: it's the opening's, or the page's own arrival.
import { APART, ENTER } from './motion'
import './enter.css'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

export function enter(things: Iterable<Element>) {
  // Coming back, everything is where it was.
  if (calm.matches || !document.documentElement.classList.contains('fresh')) return
  // Somebody who jumps (the End key, the scroll bar) is already looking: no turns, and faster.
  let y = scrollY
  let jumped = false
  addEventListener('scroll', () => {
    jumped = Math.abs(scrollY - y) > innerHeight / 2
    y = scrollY
  }, { passive: true })

  const look = new IntersectionObserver((entries) => {
    let turn = 0
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting) continue
      const thing = target as HTMLElement
      look.unobserve(thing)
      thing.removeAttribute('data-wait')
      // Its icon arrives whole, and then its piece slips out.
      for (const icon of thing.querySelectorAll('.i-icon.play')) setTimeout(() => icon.classList.remove('play'), ENTER + APART)
      // Somebody jumped over it: it's simply there. Those that come together take turns.
      if (boundingClientRect.bottom < 0) continue
      thing.style.setProperty('--turn', `${jumped ? 0 : Math.min(turn++, 5)}`)
      thing.dataset.in = jumped ? 'now' : ''
    }
    // Everything above the window counts as seen.
  }, { rootMargin: '100000px 0px 0px' })
  for (const thing of things) {
    if (thing.getBoundingClientRect().top < innerHeight) continue
    thing.setAttribute('data-wait', '')
    for (const icon of thing.querySelectorAll('[data-icon] .i-icon')) icon.classList.add('play')
    look.observe(thing)
  }
}
