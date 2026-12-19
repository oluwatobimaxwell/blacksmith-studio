import { build } from 'esbuild'
import { CliError } from '../core/cli-error.js'
import { ASSET_LOADERS } from './asset-loaders.js'
import { inlineCssPlugin } from './inline-css-plugin.js'

export type ScriptTarget = 'browser-module' | 'browser-classic' | 'node'

/** One script with everything it imports, the SDK included, in a single file. */
export class ScriptBundler {
  constructor(private readonly dir: string) {}

  async bundle(entry: string, target: ScriptTarget): Promise<string> {
    try {
      const built = await build({
        absWorkingDir: this.dir,
        entryPoints: [entry],
        bundle: true,
        write: false,
        // Minified in dev too: a screen's script travels the dev websocket whole, and an unminified React screen is
        // too big for one message.
        minify: true,
        legalComments: 'none',
        logLevel: 'silent',
        platform: target === 'node' ? 'node' : 'browser',
        format: target === 'browser-classic' ? 'iife' : 'esm',
        target: target === 'node' ? 'node22' : 'es2022',
        jsx: 'automatic',
        // Fonts and images go inside the script as data URLs, which a screen's CSP allows.
        loader: ASSET_LOADERS,
        plugins: target === 'node' ? [] : [inlineCssPlugin],
      })
      return built.outputFiles[0]?.text ?? ''
    } catch (error) {
      const said = (error as { errors?: { text: string }[] }).errors?.[0]?.text ?? String(error)
      throw new CliError(`${entry} could not be bundled: ${said}`)
    }
  }
}
