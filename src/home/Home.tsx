import { Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { codeOf, experiments } from '../data/experiments'
import { PullTab, PullTabItem } from '../experiments/pull-tab/PullTab'
import { Icon, icons } from '../icons/Icon'
import { Posts, type Post } from '../blog/Posts'
import { fetchStages, isPale, stages } from './stages'

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 10 10" width="9" height="9" aria-hidden="true">
    <path d="M2 8 8 2M3 2h5v5" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
)

declare global {
  interface Window {
    /** From drawers.js: the rows that were open when you left. */
    openDrawers?: string[]
  }
}

const rowOf = (slug: string) => `row-${slug}`
const first = experiments[0].slug
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Everything under the introduction. The introduction itself is plain HTML: Intro.astro. */
export default function Home({ posts }: { posts: Post[] }) {
  // All closed at first: the flask on the globe pours the first one out.
  const [open, setOpen] = useState<string[]>(() => {
    const left = typeof window === 'undefined' ? undefined : window.openDrawers
    return left ? experiments.map((e) => e.slug).filter((slug) => left.includes(rowOf(slug))) : []
  })
  // Drawers are filled once the page is quiet, or before, when a hand comes near one. They stay filled.
  const [filled, setFilled] = useState<ReadonlySet<string>>(new Set([first]))
  // The first time a drawer opens, what's in it comes down with it (stages.css).
  const [met, setMet] = useState<ReadonlySet<string>>(new Set())
  const [accent, setAccent] = useState<string | null>(null)

  const fill = (slug: string) => setFilled((s) => (s.has(slug) ? s : new Set(s).add(slug)))
  const show = (slugs: string[]) => {
    const added = slugs.find((slug) => !open.includes(slug))
    if (added) {
      fill(added)
      setMet((s) => (s.has(added) ? s : new Set(s).add(added)))
    }
    setOpen(slugs)
  }
  // The flask on the globe opens one from outside, and brings what's in it (src/places/pour.ts).
  useEffect(() => {
    const ask = (event: Event) => {
      const slug = (event as CustomEvent<string>).detail
      fill(slug)
      setOpen((open) => (open.includes(slug) ? open : [...open, slug]))
    }
    addEventListener('open-drawer', ask)
    return () => removeEventListener('open-drawer', ask)
  }, [])
  useBeforePaint(() => setFilled((s) => new Set([...s, ...open])), [])
  useEffect(() => {
    // Safari has no requestIdleCallback.
    const soon = window.requestIdleCallback ?? ((then: () => void) => setTimeout(then, 1000))
    let timer = 0
    const fillAll = () => {
      // The opening has the page to itself.
      if (document.documentElement.matches('.opening, .flying')) timer = window.setTimeout(fillAll, 200)
      else setFilled(new Set(experiments.map((e) => e.slug)))
    }
    soon(() => void fetchStages().then(fillAll))
    return () => clearTimeout(timer)
  }, [])
  // This step of the history remembers what's open, and how tall it is (drawers.js reads it).
  useEffect(() => {
    const keep = () => {
      const heights = open.map((slug) => [rowOf(slug), document.querySelector<HTMLElement>(`#${rowOf(slug)} .stage`)?.offsetHeight ?? 0])
      history.replaceState({ ...history.state, drawers: Object.fromEntries(heights) }, '')
    }
    keep()
    // Again once they're full.
    const later = setTimeout(keep, 1000)
    return () => clearTimeout(later)
  }, [open])
  // The color goes on the whole page, the sentence's button included.
  const wear = (hex: string) => {
    setAccent(hex)
    document.documentElement.style.setProperty('--accent', hex)
    document.querySelector('.lead .snooze-button')?.setAttribute('data-tone', isPale(hex) ? 'paper' : 'ink')
  }

  return (
    <>
      <section id="experiments">
        <h2>experiments</h2>
        <PullTab className="drawers" multiple value={open} onValueChange={show} headingLevel={3}>
          {experiments.map(({ slug, icon, name, line, code }) => {
            const Stage = stages[slug]
            return (
              <PullTabItem
                key={slug}
                id={rowOf(slug)}
                value={slug}
                // Its paper takes the hue of its icon; color bloom paints its own.
                data-i-tone={icons[icon].hue}
                onPointerEnter={() => fill(slug)}
                onFocus={() => fill(slug)}
                aside={
                  code && (
                    <a className="code" href={codeOf(slug)} target="_blank" rel="noopener noreferrer" aria-label={`code of ${name}, opens a new tab`}>
                      code <Arrow />
                    </a>
                  )
                }
                title={
                  <span className="row" data-icon={icon}>
                    <Icon name={icon} />
                    <span className="row__words">
                      <span>{name}</span> <span className="muted">{line}</span>
                    </span>
                  </span>
                }
              >
                <div className="stage" data-stage={slug} data-new={met.has(slug) || undefined}>
                  {filled.has(slug) && (
                    <Suspense>
                      <Stage accent={accent} onAccent={wear} />
                    </Suspense>
                  )}
                </div>
              </PullTabItem>
            )
          })}
        </PullTab>
      </section>

      {/* The blog shows up with its first post. */}
      {posts.length > 0 && (
        <section id="blog">
          <h2>blog</h2>
          <Posts posts={posts} />
        </section>
      )}
    </>
  )
}
