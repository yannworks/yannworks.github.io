// An experiment in a post, the same as in its drawer on the home page (src/home/stages.tsx).
import { StrictMode, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Slug } from '../data/experiments'
import { stages } from '../home/stages'

function Live({ slug, wear }: { slug: Slug; wear: (hex: string) => void }) {
  const [accent, setAccent] = useState<string | null>(null)
  const Stage = stages[slug]
  return (
    <Suspense>
      <Stage accent={accent} onAccent={(hex) => { setAccent(hex); wear(hex) }} />
    </Suspense>
  )
}

export function show(figure: HTMLElement) {
  const stage = figure.querySelector<HTMLElement>('.stage')!
  // A color picked here paints its own paper, like at home.
  const wear = (hex: string) => {
    figure.style.setProperty('--accent', hex)
  }
  createRoot(stage).render(<StrictMode><Live slug={figure.dataset.try as Slug} wear={wear} /></StrictMode>)
}
