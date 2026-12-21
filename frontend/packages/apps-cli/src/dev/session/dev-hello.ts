import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { BundleFiles } from '../../bundle/bundle-files.js'
import { AppFiles } from '../../project/app-files.js'
import type { AppProject, Manifest } from '../../project/app-project.js'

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
      files: BundleFiles.named(files, project.serverEntry),
      skills: Object.fromEntries(skills),
    }
  }
}
