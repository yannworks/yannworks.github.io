import { icons as family } from './icons.js'
import './icons.css'

type Sign = { hue: string; svg: string }
export type IconName = keyof typeof family
export const icons: Record<IconName, Sign> = family

/** One icon of the family, in its box. The word around it, or its link, is what gets read out. */
export const Icon = ({ name }: { name: IconName }) => (
  <span className="ico" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icons[name].svg }} />
)
