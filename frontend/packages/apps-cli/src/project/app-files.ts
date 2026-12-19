import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { CliError } from '../core/cli-error.js'

/** Folders and files that are the developer's, never the app's. */
const LEFT_OUT = new Set(['node_modules', 'dist', 'package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml'])

/** The app's own files under its folder, as bundle paths, never going into the developer's own folders. */
export class AppFiles {
  static isLeftOut(name: string): boolean {
    return name.startsWith('.') || LEFT_OUT.has(name)
  }

  async list(root: string, under = ''): Promise<string[]> {
    let found
    try {
      found = await readdir(join(root, under), { withFileTypes: true })
    } catch {
      throw new CliError(`${join(root, under)} could not be read.`)
    }
    const nested = await Promise.all(
      found
        .filter((each) => !AppFiles.isLeftOut(each.name))
        .map(async (each) => {
          const path = under ? `${under}/${each.name}` : each.name
          if (each.isDirectory()) return this.list(root, path)
          return each.isFile() && !path.endsWith('.zip') ? [path] : []
        }),
    )
    return nested.flat().sort()
  }
}
