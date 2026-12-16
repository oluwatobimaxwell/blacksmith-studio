import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

/** The built page of jobs: beside the server in the image, or wherever `RENDERER_PAGE` names. */
const DIST = (process.env.RENDERER_PAGE ?? new URL('../dist/', import.meta.url).pathname).replace(/\/?$/, '/')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }

/** The built page and its fonts, for the renderer's own browser to open. */
export async function servePage(path, res) {
  const file = normalize(join(DIST, path === '/' ? 'index.html' : path))
  if (!file.startsWith(DIST)) return res.writeHead(404).end()
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
  } catch {
    res.writeHead(404).end()
  }
}
