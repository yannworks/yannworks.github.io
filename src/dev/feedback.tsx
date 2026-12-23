// Development only: mounts the agentation toolbar so Yann can annotate the
// page. The endpoint is the local agentation server (`npm run dev` starts it
// next to the site), which the agent reads back.
import { createRoot } from 'react-dom/client'
import { Agentation } from 'agentation'

const host = document.createElement('div')
host.id = 'dev-feedback'
document.body.append(host)
createRoot(host).render(<Agentation endpoint="http://localhost:4747" appName="portfolio" />)
