import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { packageRoot } from './package-root.js'

/** The starters' files, as files: the package's `templates/` folder. */
const TEMPLATES = join(packageRoot(), 'templates')

/** Where a template file says the app's name, filled in when it is written. */
const APP_NAME_MARK = '__APP_NAME__'

/** One of the starters' template folders, such as `react-ui` or `server-ts`, as the files it writes: each path as it
 *  is under the folder, with the app's name filled in. */
export function templateFiles(folder: string, name: string): Record<string, string> {
  const root = join(TEMPLATES, folder)
  const files: Record<string, string> = {}
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    files[relative(root, path).split(sep).join('/')] = readFileSync(path, 'utf8').replaceAll(APP_NAME_MARK, name)
  }
  return files
}
