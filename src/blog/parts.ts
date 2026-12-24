// Which part is being read: the last title that went above the upper third of the window. Nothing is
// measured while somebody scrolls, the browser says when a title crosses that line.
export function parts(root: ParentNode) {
  const links = [...root.querySelectorAll<HTMLAnchorElement>('.parts a')]
  if (!links.length) return
  const titles = links.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1)))!)
  const above = new Set<Element>()
  let atEnd = false

  const mark = () => {
    const now = atEnd ? links.length - 1 : titles.findLastIndex((title) => above.has(title))
    links.forEach((link, i) => (i === now ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current')))
  }
  // Everything above the window counts, or a jump over three titles would say nothing.
  const line = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) above[isIntersecting ? 'add' : 'delete'](target)
    mark()
  }, { rootMargin: '1000000px 0px -66% 0px' })
  titles.forEach((title) => line.observe(title))

  // The last part can be too short to ever get up there: at the end of the page, it's the one.
  new IntersectionObserver(([entry]) => {
    atEnd = entry.isIntersecting
    mark()
  }).observe(root.querySelector('.post footer + .back')!)
}
