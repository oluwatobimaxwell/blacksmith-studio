import { lstat } from 'node:fs/promises'
import { join, posix } from 'node:path'

/** A starter file a folder may have already, as a git checkout does; the folder's own is kept. */
const KEPT_IF_THERE = new Set(['.gitignore'])

/** What a folder already holds of a starter's paths: those it keeps as they are (`kept`), and those that stop the
 *  starter being written (`clashing`): a file in its place, or a file where one of its folders goes. Checked before
 *  anything is written, so a clash leaves the folder as it was. */
export async function starterClashes(
  dir: string,
  paths: readonly string[],
): Promise<{ kept: string[]; clashing: string[] }> {
  const kind = async (path: string) => {
    const found = await lstat(join(dir, path)).catch(() => null)
    return found === null ? 'none' : found.isDirectory() ? 'folder' : 'file'
  }
  const kept: string[] = []
  const clashing = new Set<string>()
  for (const path of paths) {
    const parts = path.split('/')
    for (let depth = 1; depth < parts.length; depth++) {
      const folder = posix.join(...parts.slice(0, depth))
      if ((await kind(folder)) === 'file') clashing.add(folder)
    }
    const here = await kind(path)
    if (here === 'file' && KEPT_IF_THERE.has(path)) kept.push(path)
    else if (here !== 'none') clashing.add(path)
  }
  return { kept, clashing: [...clashing].sort() }
}
