import { readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'
import JSZip from 'jszip'
import { AppFiles } from '../project/app-files.js'
import type { AppProject } from '../project/app-project.js'
import type { BuiltBundle } from './built-bundle.js'
import { PageScripts } from '../project/page-scripts.js'
import { ScriptBundler, type ScriptTarget } from '../project/script-bundler.js'

/** The app's bundle: its manifest and files, with each screen's scripts and the backend's entry bundled so the SDK
 *  and anything else they import travel inside them. Scripts nothing loads are left out. */
export class BundleBuilder {
  async build(project: AppProject): Promise<BuiltBundle> {
    const entry = project.serverEntry
    const kept = (await new AppFiles().list(project.dir)).filter(
      (path) =>
        path !== 'manifest.json' &&
        !(path.startsWith('ui/') && PageScripts.isScript(path)) &&
        !(entry && path.startsWith('server/')),
    )
    const read = await Promise.all(kept.map(async (path) => ({ path, data: await readFile(join(project.dir, path)) })))

    const zip = new JSZip()
    const scripts = new Map<string, ScriptTarget>()
    for (const { path, data } of read) {
      if (!path.endsWith('.html')) {
        zip.file(path, data)
        continue
      }
      const html = data.toString('utf8')
      for (const script of PageScripts.of(html)) {
        scripts.set(posix.join(posix.dirname(path), script.src), script.isModule ? 'browser-module' : 'browser-classic')
      }
      zip.file(path, PageScripts.pointedAtJs(html))
    }
    if (entry) scripts.set(entry, 'node')

    const bundler = new ScriptBundler(project.dir)
    const bundled = await Promise.all(
      [...scripts].map(
        async ([source, target]) => [PageScripts.js(source), await bundler.bundle(source, target)] as const,
      ),
    )
    for (const [path, code] of bundled) zip.file(path, code)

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
