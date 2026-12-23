// `npm run dev`: starts the site (astro dev, port 4440) and the agentation
// feedback server (HTTP, port 4747) together, and stops both together.
// The feedback server receives Yann's annotations from the toolbar; Claude
// Code reads them through its MCP server, configured with --mcp-only so it
// never binds the port itself (no clash between two Claude sessions).
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const bin = (name) => fileURLToPath(new URL(`../node_modules/.bin/${name}`, import.meta.url))
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' }

// stdin stays an open pipe: the server also speaks MCP on stdio and would
// exit when its stdin closes.
const feedback = spawn(bin('agentation-mcp'), ['server', '--port', '4747'], { cwd: root, env, stdio: ['pipe', 'inherit', 'inherit'] })
const site = spawn(bin('astro'), ['dev', '--port', '4440', ...process.argv.slice(2)], { cwd: root, env, stdio: 'inherit' })
const children = [feedback, site]

let stopping = false
const stop = (code = 0) => {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill('SIGTERM')
  process.exit(code)
}
// The site keeps running without the feedback server (port 4747 already
// taken, for example): annotations then wait in the toolbar until it is back.
feedback.on('exit', (code) => {
  if (!stopping) console.log(`[dev] feedback server stopped (code ${code}); the site keeps running.`)
})
site.on('exit', (code) => stop(code ?? 0))
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
