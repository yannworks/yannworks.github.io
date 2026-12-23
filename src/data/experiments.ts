// The experiments shown on the home page, in order. Each one lives in src/experiments/<slug>/ and
// started at github.com/yannworks/experiments; here they are repainted and sized for this page.
// `line` is what the row says about it, `icon` its name in src/icons. All closed when
// the page arrives: the flask on the globe opens the first one. `code` is false while a piece isn't on the experiments site yet.
export const experiments = [
  { slug: 'die-cut', icon: 'dieCut', name: 'die cut', line: 'stickers you can throw', code: true },
  { slug: 'snooze-button', icon: 'snoozeButton', name: 'snooze button', line: 'the sleepy one up there', code: true },
  { slug: 'gem-clip', icon: 'gemClip', name: 'gem clip', line: 'a paper clip that copies', code: true },
  { slug: 'color-bloom', icon: 'colorBloom', name: 'color bloom', line: 'one dot, twelve colors', code: true },
  { slug: 'tape-measure', icon: 'tapeMeasure', name: 'tape measure', line: 'pull it, the page follows', code: false },
] as const

export type Slug = (typeof experiments)[number]['slug']
export const codeOf = (slug: Slug) => `https://yannworks.github.io/experiments/#/${slug}`
