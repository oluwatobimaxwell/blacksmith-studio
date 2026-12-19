import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { CliError } from '../core/cli-error.js'

/** The folders Studio reads from a bundle: the screens (with the logo and screenshots), the backend, and the skills'
 *  Markdown. With `manifest.json`, they are all of an app; everything else in its folder is the developer's. */
const APP_FOLDERS = new Set(['ui', 'server', 'skills'])

/** Left out inside those folders too: packages, build output, and dotfiles. */
const SKIPPED = new Set(['node_modules', 'dist'])

/** The app's own files under its folder, as bundle paths. */
export class AppFiles {
  static isAppPath(path: string): boolean {
    const parts = path.split('/')
    if (parts.some((part) => part.startsWith('.') || SKIPPED.has(part))) return false
    return path === 'manifest.json' || (parts.length > 1 && APP_FOLDERS.has(parts[0]!))
  }

  async list(root: string, under = ''): Promise<string[]> {
    let found
    try {
      found = await readdir(join(root, under), { withFileTypes: true })
    } catch {
      throw new CliError(`${join(root, under)} could not be read.`)
    }
    const nested = await Promise.all(
      found.map(async (each) => {
        const path = under ? `${under}/${each.name}` : each.name
        if (each.isDirectory()) {
          const skipped = each.name.startsWith('.') || SKIPPED.has(each.name)
          return !skipped && (under || APP_FOLDERS.has(each.name)) ? this.list(root, path) : []
        }
        return each.isFile() && AppFiles.isAppPath(path) && !path.endsWith('.zip') ? [path] : []
      }),
    )
    return nested.flat().sort()
  }
}
