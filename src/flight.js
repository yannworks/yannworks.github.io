// Goes in the head of every page. Things show up on a page you open, not on one you come back to (enter.css).
{
  const root = document.documentElement
  const back = performance.getEntriesByType('navigation')[0]?.type === 'back_forward'
  if (!back) root.classList.add('fresh')
  // Coming back, the first picture waits for the drawers: the page has its length, and your place in it.
  else document.head.append(Object.assign(document.createElement('link'), { rel: 'expect', href: '#drawers', blocking: 'render' }))

  // From one page to another, two things are the same on both sides and fly (motion.css): the sign of the post you
  // open or leave, and his name. Only if you can see them: nothing flies in from outside the window.
  const seen = (el) => {
    const box = el.getBoundingClientRect()
    return box.bottom > 0 && box.top < innerHeight
  }
  const name = (other) => {
    const path = other && new URL(other).pathname
    const row = [...document.querySelectorAll('.posts a')].find((a) => a.pathname === path)?.querySelector('.posts__sign')
    for (const el of document.querySelectorAll('.posts__sign')) el.style.viewTransitionName = ''
    const signs = [row, document.querySelector('.post__sign')].filter((el) => el && seen(el))
    signs.forEach((el, i) => (el.style.viewTransitionName = i ? 'none' : 'sign'))
    for (const el of document.querySelectorAll('.name, .back__name')) el.style.viewTransitionName = seen(el) ? 'yann' : 'none'
  }
  addEventListener('pageswap', (event) => event.viewTransition && name(event.activation?.entry.url))
  addEventListener('pagereveal', (event) => {
    if (!event.viewTransition) return
    // It flew in, so it doesn't fade in as well.
    root.classList.add('flown')
    name(window.navigation?.activation?.from?.url)
  })
}
