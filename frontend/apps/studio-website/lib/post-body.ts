import { readFileSync } from 'node:fs'
import path from 'node:path'

/** Where each post keeps its folder: its details, its Markdown body and its audio scripts. */
const POSTS_DIR = path.join(process.cwd(), 'data', 'blog', 'posts')

/** A post's body, read at build time. Server only: it reads the file system. */
export function readPostBody(slug: string): string {
  return readFileSync(path.join(POSTS_DIR, slug, `${slug}.md`), 'utf8')
}
