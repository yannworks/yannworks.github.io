// Goes in the page right after the list, before the first frame: the drawers are how you left them. On the way back
// and after a reload, this step of the browser's history knows them; a link to a row (/#row-gem-clip) opens it.
{
  const rows = [...document.querySelectorAll('.drawers > .pull-tab__item')]
  const named = rows.find((row) => location.hash === `#${row.id}`)
  // Each open drawer with its height: some fill up later, and the scroll needs the page at its full length now.
  const open = history.state?.drawers ?? (named && { [named.id]: 0 })
  if (open) {
    for (const row of rows) {
      const is = row.id in open
      row.dataset.state = is ? 'open' : 'closed'
      row.querySelector('.pull-tab__trigger').setAttribute('aria-expanded', is)
      if (open[row.id]) row.style.setProperty('--room', `${open[row.id]}px`)
    }
    window.openDrawers = rows.map((row) => row.id).filter((id) => id in open)
  }
  // The browser puts you back where you were, but on a phone only once the page is loaded: too late for the first
  // picture. So the page does it now, to the same place.
  try {
    if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') scrollTo(0, Number(sessionStorage.getItem('left-at')))
    addEventListener('pagehide', () => sessionStorage.setItem('left-at', String(scrollY)))
  } catch {
    // No storage here: the browser does it alone.
  }
}
