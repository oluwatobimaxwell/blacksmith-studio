import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import JSZip from 'jszip'
import { AppFiles } from '../project/app-files.js'
import type { AppProject } from '../project/app-project.js'
import { ScreenBuilder } from '../project/screen-builder.js'
import { ServerBundler } from '../project/server-bundler.js'
import { BundleFiles } from './bundle-files.js'
import type { BuiltBundle } from './built-bundle.js'

/** The app's bundle: its manifest and skills, the screens built with Vite, and the backend's entry bundled, so the SDK
 *  and anything else they import travel inside them. */
export class BundleBuilder {
  async build(project: AppProject): Promise<BuiltBundle> {
    const { dir, serverEntry: entry } = project
    const sources = await new AppFiles().list(dir)
    const [copied, screens, server] = await Promise.all([
      Promise.all(
        BundleFiles.copied(sources, entry).map(async (path) => [path, await readFile(join(dir, path))] as const),
      ),
      new ScreenBuilder(dir).build(sources),
      entry
        ? new ServerBundler(dir).bundle(entry).then((code) => [ServerBundler.outputOf(entry), code] as const)
        : undefined,
    ])

    const zip = new JSZip()
    for (const [path, data] of [...copied, ...screens]) zip.file(path, data)
    if (server) zip.file(...server)
    const manifest = project.bundledManifest()
    zip.file('manifest.json', JSON.stringify(manifest, null, 2))

    const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
    const files = Object.values(zip.files)
      .filter((each) => !each.dir)
      .map((each) => each.name)
      .sort()
    return { name: `${manifest.id}-${manifest.version}.zip`, bytes, files }
  }
}
