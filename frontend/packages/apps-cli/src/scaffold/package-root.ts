import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PACKAGE_NAME = '@blacksmith/apps-cli'

/** The CLI's own package folder, found up from this file, so it holds wherever the file sits: in `src/` when run from
 *  source, in `dist/` once built, in a project's `node_modules` once installed. */
export function packageRoot(from: string = fileURLToPath(import.meta.url)): string {
  for (let folder = dirname(from); folder !== dirname(folder); folder = dirname(folder)) {
    const manifest = join(folder, 'package.json')
    if (existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).name === PACKAGE_NAME) return folder
  }
  throw new Error(`Could not find the ${PACKAGE_NAME} package above ${from}.`)
}
