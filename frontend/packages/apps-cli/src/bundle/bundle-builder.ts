import { readdir, readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'
import JSZip from 'jszip'
import { CliError } from '../cli-error.js'
import type { AppProject } from './app-project.js'
import type { BuiltBundle } from './built-bundle.js'
import { PageScripts } from './page-scripts.js'
import { ScriptBundler, type ScriptTarget } from './script-bundler.js'

/** Folders and files that are the developer's, never the app's. */
const LEFT_OUT = new Set(['node_modules', 'dist', 'package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml'])
const SCRIPT = /\.(?:[cm]?js|[cm]?ts|tsx|jsx)$/

/** The app's bundle: its manifest and files, with each screen's scripts and the backend's entry bundled so the SDK
 *  and anything else they import travel inside them. Scripts nothing loads are left out. */
export class BundleBuilder {
  async build(project: AppProject): Promise<BuiltBundle> {
    const entry = project.serverEntry
    const kept = (await this.files(project.dir)).filter(
      (path) =>
        path !== 'manifest.json' &&
        !(path.startsWith('ui/') && SCRIPT.test(path)) &&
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

    const manifest = structuredClone(project.manifest)
    if (entry) manifest.server = { ...manifest.server, entry: PageScripts.js(entry) }
    zip.file('manifest.json', JSON.stringify(manifest, null, 2))

    const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
    const files = Object.values(zip.files)
      .filter((each) => !each.dir)
      .map((each) => each.name)
      .sort()
    return { name: `${manifest.id}-${manifest.version}.zip`, bytes, files }
  }

  /** Every file under the app's folder, as bundle paths, never going into the developer's own folders. */
  private async files(root: string, under = ''): Promise<string[]> {
    let found
    try {
      found = await readdir(join(root, under), { withFileTypes: true })
    } catch {
      throw new CliError(`${join(root, under)} could not be read.`)
    }
    const nested = await Promise.all(
      found
        .filter((each) => !each.name.startsWith('.') && !LEFT_OUT.has(each.name))
        .map(async (each) => {
          const path = under ? `${under}/${each.name}` : each.name
          if (each.isDirectory()) return this.files(root, path)
          return each.isFile() && !path.endsWith('.zip') ? [path] : []
        }),
    )
    return nested.flat().sort()
  }
}
