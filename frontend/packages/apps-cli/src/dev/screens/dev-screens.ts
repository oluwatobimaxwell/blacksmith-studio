import { access, readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'
import { CliError } from '../../core/cli-error.js'
import { PageScripts } from '../../project/page-scripts.js'
import { ScriptBundler } from '../../project/script-bundler.js'
import { contentTypeOf } from './content-type.js'
import { TunnelAnswers } from '../tunnel/tunnel-answers.js'
import type { TunnelAnswer } from '../tunnel/tunnel-messages.js'

/** What a script served as `x.js` may be written as. */
const SOURCES = ['.js', '.ts', '.tsx', '.mts', '.jsx']

/** The app's screen files as they are on disk now: pages with their scripts pointed at `.js`, and each script bundled
 *  afresh when asked for, so a save shows on the next load. Nothing outside `ui/` is served. */
export class DevScreens {
  /** Whether each page's script, by its served path, is a module, as the page that loads it says. */
  private readonly modules = new Map<string, boolean>()

  constructor(
    private readonly dir: string,
    private readonly bundler = new ScriptBundler(dir),
  ) {}

  async answer(asked: string): Promise<TunnelAnswer> {
    const path = posix.normalize(asked)
    if (!path.startsWith('ui/')) return TunnelAnswers.text(404, 'Not found.')
    try {
      if (path.endsWith('.html')) return await this.page(path)
      if (path.endsWith('.js')) {
        const source = await this.source(path)
        if (source) return await this.script(path, source)
      }
      return DevScreens.file(path, await readFile(join(this.dir, path)))
    } catch (error) {
      if (error instanceof CliError) return TunnelAnswers.text(500, error.message)
      return TunnelAnswers.text(404, 'Not found.')
    }
  }

  private async page(path: string): Promise<TunnelAnswer> {
    const html = await readFile(join(this.dir, path), 'utf8')
    for (const script of PageScripts.of(html)) {
      this.modules.set(PageScripts.js(posix.join(posix.dirname(path), script.src)), script.isModule)
    }
    return DevScreens.file(path, Buffer.from(PageScripts.pointedAtJs(html)))
  }

  private async script(path: string, source: string): Promise<TunnelAnswer> {
    const code = await this.bundler.bundle(
      source,
      this.modules.get(path) === false ? 'browser-classic' : 'browser-module',
    )
    return DevScreens.file(path, Buffer.from(code))
  }

  private async source(path: string): Promise<string | undefined> {
    const stem = path.slice(0, -'.js'.length)
    for (const extension of SOURCES) {
      const candidate = `${stem}${extension}`
      if (
        await access(join(this.dir, candidate)).then(
          () => true,
          () => false,
        )
      )
        return candidate
    }
    return undefined
  }

  private static file(path: string, body: Buffer): TunnelAnswer {
    return TunnelAnswers.bytes(200, contentTypeOf(path), body)
  }
}
