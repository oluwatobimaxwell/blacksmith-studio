import { readFile, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import type { Rollup } from 'vite'
import { CliError } from '../core/cli-error.js'

const SCRIPT_FILE = /\.(?:[cm]?js|[cm]?ts|tsx|jsx)$/

/** The app's screens, everything under `ui/` its bundle carries: the files carried as they are, such as the logo, and
 *  every page built together with Vite, each page's scripts and styles with what they import, shared code in chunks of
 *  its own and a lazy import in its own file, under `ui/assets/`. Paths are relative, as a version's screens are served
 *  under its own folder. The CLI owns the config: an app keeps none. */
export class ScreenBuilder {
  constructor(private readonly dir: string) {}

  /** A page, which Vite builds from. */
  static isPage(path: string): boolean {
    return path.startsWith('ui/') && path.endsWith('.html')
  }

  /** A script under `ui/`: Vite builds it into the pages, and it is never carried as it is. */
  static isSource(path: string): boolean {
    return path.startsWith('ui/') && SCRIPT_FILE.test(path)
  }

  /** A file under `ui/` carried as it is: neither a page nor a script. */
  static isCopied(path: string): boolean {
    return path.startsWith('ui/') && !ScreenBuilder.isPage(path) && !ScreenBuilder.isSource(path)
  }

  /** The screens' files by the names the app gave them: its pages and copied files, Vite's hashed assets aside. */
  static named(files: readonly string[]): string[] {
    return files.filter((path) => ScreenBuilder.isPage(path) || ScreenBuilder.isCopied(path))
  }

  /** Every screen file by its bundle path, `ui/index.html`, `ui/logo.svg` and `ui/assets/…`, of the app's files. */
  async build(files: readonly string[]): Promise<Map<string, Uint8Array>> {
    const copied = files.filter(ScreenBuilder.isCopied)
    const [read, built] = await Promise.all([
      Promise.all(copied.map(async (path) => [path, await readFile(join(this.dir, path))] as const)),
      this.vite(files.filter(ScreenBuilder.isPage)),
    ])
    return new Map<string, Uint8Array>([...read, ...built])
  }

  private async vite(pages: readonly string[]): Promise<[string, Uint8Array][]> {
    if (pages.length === 0) return []
    // Loaded here, so commands that build no screens never pay for Vite.
    const { build } = await import('vite')
    // Vite names each page by its path under the root, which must be the folder's real path, behind any link.
    const dir = await realpath(this.dir)
    const built = (await build({
      root: join(dir, 'ui'),
      base: './',
      configFile: false,
      publicDir: false,
      logLevel: 'silent',
      esbuild: { jsx: 'automatic' },
      // Inline, so no PostCSS config above the app's folder is picked up.
      css: { postcss: {} },
      build: {
        write: false,
        target: 'es2022',
        modulePreload: { polyfill: false },
        rollupOptions: { input: pages.map((page) => join(dir, page)) },
      },
    }).catch((error: Error) => {
      throw new CliError(`The screens could not be built: ${error.message}`)
    })) as Rollup.RollupOutput | Rollup.RollupOutput[]
    return [built].flat().flatMap((output) =>
      output.output.map((file): [string, Uint8Array] => {
        const content = file.type === 'chunk' ? file.code : file.source
        return [`ui/${file.fileName}`, typeof content === 'string' ? Buffer.from(content) : content]
      }),
    )
  }
}
