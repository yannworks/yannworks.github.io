// `astro check` and `astro build` leave the drafts out, then rewrite the list of the posts' pictures
// in .astro/, which a running dev server reads too: the drafts lost their pictures. So whatever isn't
// the dev server puts .astro/ back as it found it when it ends, also when it fails.
// Called by src/content.config.ts, which Astro reads before it writes anything there.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const HOME = join(process.cwd(), '.astro')
const KEPT = join(HOME, 'kept')
// The dev server's own: a build never writes them.
const OWN = /^(data-store\.json|dev\.json|settings\.json|.*\.log|kept)$/

/** @param {string} root @returns {[string, string][]} */
const read = (root) =>
  readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((name) => !OWN.test(name.split('/')[0]) && name !== 'pid' && statSync(join(root, name)).isFile())
    .map((name) => [name, readFileSync(join(root, name), 'utf8')])

/** @param {string} path @param {string} text */
const write = (path, text) => {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return
  mkdirSync(dirname(path), { recursive: true })
  // In one go: the dev server never reads half a file.
  writeFileSync(`${path}.kept`, text)
  renameSync(`${path}.kept`, path)
}

const putBack = () => {
  for (const [name, text] of read(KEPT)) write(join(HOME, name), text)
  rmSync(KEPT, { recursive: true })
}

const alive = () => {
  try {
    return process.kill(Number(readFileSync(join(KEPT, 'pid'), 'utf8')), 0)
  } catch {
    return false
  }
}

let kept = false
export function keep() {
  // On a fresh copy of the project there's nothing to protect.
  if (kept || !existsSync(HOME)) return
  if (existsSync(KEPT)) {
    if (alive()) throw new Error('another build or check is running: wait for it, then try again')
    // The last one was killed before it could tidy up.
    putBack()
  }
  kept = true
  const files = read(HOME)
  mkdirSync(KEPT)
  writeFileSync(join(KEPT, 'pid'), `${process.pid}`)
  for (const [name, text] of files) write(join(KEPT, name), text)
  process.on('exit', putBack)
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => process.exit(1))
}
