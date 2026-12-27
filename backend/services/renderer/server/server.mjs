import { createServer } from 'node:http'
import { chromium } from 'playwright-core'
import { answer } from './answer-call.mjs'
import { browse } from './browse-page.mjs'
import { jobNames, runJob } from './job-page.mjs'
import { readFiles } from './read-files.mjs'
import { servePage } from './static-page.mjs'

/**
 * The renderer: one headless Chromium that opens our page of jobs and runs one in a fresh page for each call, such
 * as building the agent's whiteboard edits or drawing a board for the agent to see. Callers send the shared token.
 *
 *   POST /jobs/<name>  { ...input, files?: { id: link } }  → the job's JSON answer
 *   POST /browse       { url, steps: [{ do, target?, text? }], box? } → a screenshot and the text of a site after the
 *                      steps; with `box`, an app running in that sandbox, opened as localhost
 *   GET  /health                                           → ok
 *
 * A job's `files` are read here into data URLs before it runs.
 */
const PORT = Number(process.env.PORT ?? 8090)
const TOKEN = process.env.RENDERER_TOKEN ?? ''
const ORIGIN = `http://127.0.0.1:${PORT}`
const JOB_PATH = /^\/jobs\/([a-z0-9.-]+)$/

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--font-render-hinting=none'],
})

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', ORIGIN).pathname
  if (req.method === 'GET' && path === '/health') return res.writeHead(200).end('ok')
  if (req.method === 'GET') return servePage(path, res)
  if (req.method === 'POST' && path === '/browse')
    return answer(req, res, TOKEN, 'browse', (input) => browse(browser, input))
  const name = req.method === 'POST' ? JOB_PATH.exec(path)?.[1] : undefined
  if (!name || !jobs.has(name)) return res.writeHead(404).end()
  return answer(req, res, TOKEN, name, async (input) => {
    const files = input.files ? { files: await readFiles(input.files) } : {}
    return runJob(browser, ORIGIN, name, { ...input, ...files })
  })
})

await new Promise((resolve) => server.listen(PORT, resolve))
/** The jobs the page has, read once it is served: only these are run. */
const jobs = new Set(await jobNames(browser, ORIGIN))
console.log(`renderer on ${PORT}: ${[...jobs].join(', ')}`)
