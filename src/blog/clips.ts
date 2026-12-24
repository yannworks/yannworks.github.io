import { CLIP_INNER, CLIP_OUTER, gemClip } from '../experiments/gem-clip/clip'
import '../experiments/gem-clip/GemClip.css'

const wire = (behind = false) => `
  <span class="gem-clip__clip-body" aria-hidden="true">
    <svg viewBox="0 0 40 100" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      ${behind ? `<path d="${CLIP_INNER}" vector-effect="non-scaling-stroke"/>` : ''}
      <path d="${CLIP_OUTER}" vector-effect="non-scaling-stroke"/>
    </svg>
  </span>`

/** A long block shows its beginning, so the post can be crossed. The clip copies all of it, open or not. Without a
    script, or when it's hardly longer than what would be shown, it's all there. */
function fold(paper: HTMLPreElement) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  if (paper.scrollHeight < 25 * rem) return
  const lines = paper.innerText.trimEnd().split('\n').length
  const more = document.createElement('button')
  more.type = 'button'
  more.className = 'unfold'
  more.textContent = `show all ${lines} lines`
  paper.dataset.folded = ''
  paper.after(more)
  more.addEventListener('click', () => {
    delete paper.dataset.folded
    // The button goes, so the keyboard goes on from the block.
    paper.tabIndex = -1
    paper.focus({ preventScroll: true })
    more.remove()
  })
}

export function clips(root: ParentNode) {
  root.querySelectorAll('pre').forEach((paper) => {
    const block = document.createElement('div')
    block.className = 'clipped gem-clip'
    block.dataset.status = 'idle'
    paper.replaceWith(block)
    block.innerHTML = `
      <span class="gem-clip__clip gem-clip__clip--back">${wire(true)}</span>
      <button type="button" class="gem-clip__clip gem-clip__clip--front" aria-label="copy this code">
        ${wire()}
        <span class="gem-clip__note" aria-hidden="true"><span>copy</span></span>
      </button>
      <span class="gem-clip__sr" role="status"></span>`
    const button = block.querySelector('button')!
    button.before(paper)
    const clip = gemClip(block)
    fold(paper)
    button.addEventListener('click', (event) => {
      // The page puts no-break spaces inside « »: they aren't part of the text.
      const value = paper.innerText.trimEnd().replace(/\u00a0/g, ' ')
      void clip.copy(value, event.detail === 0)
    })
  })
}
