import { build } from 'esbuild'
import { CliError } from '../core/cli-error.js'

/** The app's backend: its entry with everything it imports, the SDK included, in one file for Node. */
export class ServerBundler {
  constructor(private readonly dir: string) {}

  /** The file an entry is bundled into: `server/index.ts` into `server/index.js`. */
  static outputOf(entry: string): string {
    return entry.replace(/\.(?:ts|mts|tsx|jsx)$/, '.js')
  }

  async bundle(entry: string): Promise<string> {
    try {
      const built = await build({
        absWorkingDir: this.dir,
        entryPoints: [entry],
        bundle: true,
        write: false,
        minify: true,
        legalComments: 'none',
        logLevel: 'silent',
        platform: 'node',
        format: 'esm',
        target: 'node22',
      })
      return built.outputFiles[0]?.text ?? ''
    } catch (error) {
      const said = (error as { errors?: { text: string }[] }).errors?.[0]?.text ?? String(error)
      throw new CliError(`${entry} could not be bundled: ${said}`)
    }
  }
}
