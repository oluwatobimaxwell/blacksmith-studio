import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { AppFiles } from '../../project/app-files.js'
import type { AppProject, Manifest } from '../../project/app-project.js'
import { PageScripts } from '../../project/page-scripts.js'

export interface Hello {
  type: 'hello'
  key: string
  manifest: Manifest
  files: string[]
  skills: Record<string, string>
}

/** What the CLI tells Studio of the app when it connects: its manifest and files as its bundle would carry them, so
 *  Studio checks it as it checks an upload, and its skills' text. */
export class DevHello {
  static async of(project: AppProject, key: string): Promise<Hello> {
    const files = await new AppFiles().list(project.dir)
    const skills = await Promise.all(
      project.skillFiles
        .filter((file) => files.includes(file))
        .map(async (file) => [file, await readFile(join(project.dir, file), 'utf8')] as const),
    )
    return {
      type: 'hello',
      key,
      manifest: project.bundledManifest(),
      files: DevHello.bundlePaths(files, project.serverEntry),
      skills: Object.fromEntries(skills),
    }
  }

  /** Screen scripts as the `.js` they are served as; of `server/`, only the backend's bundled entry. */
  static bundlePaths(files: readonly string[], entry: string | undefined): string[] {
    const paths = files
      .filter((path) => path !== 'manifest.json' && !(entry && path.startsWith('server/')))
      .map((path) => (path.startsWith('ui/') && PageScripts.isScript(path) ? PageScripts.js(path) : path))
    return [...new Set(entry ? [...paths, PageScripts.js(entry)] : paths)].sort()
  }
}
