import { build } from 'esbuild'
import { CliError } from '../core/cli-error.js'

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
        minify: true,
        legalComments: 'none',
        logLevel: 'silent',
        platform: target === 'node' ? 'node' : 'browser',
        format: target === 'browser-classic' ? 'iife' : 'esm',
        target: target === 'node' ? 'node22' : 'es2022',
      })
      return built.outputFiles[0]?.text ?? ''
    } catch (error) {
      const said = (error as { errors?: { text: string }[] }).errors?.[0]?.text ?? String(error)
      throw new CliError(`${entry} could not be bundled: ${said}`)
    }
  }
}
