import { posix } from 'node:path'
import { AppFiles } from '../../project/app-files.js'
import { CliError } from '../../core/cli-error.js'
import { ScreenBuilder } from '../../project/screen-builder.js'
import { contentTypeOf } from './content-type.js'
import { TunnelAnswers } from '../tunnel/tunnel-answers.js'
import type { TunnelAnswer } from '../tunnel/tunnel-messages.js'

/** The app's screens as they are on disk now, built as an upload builds them, once and again after each save.
 *  Nothing outside `ui/` is served. */
export class DevScreens {
  private built?: Promise<Map<string, Uint8Array>>

  constructor(
    private readonly dir: string,
    private readonly builder = new ScreenBuilder(dir),
  ) {}

  /** The screens changed: the next request builds them again. */
  changed() {
    this.built = undefined
  }

  async answer(asked: string): Promise<TunnelAnswer> {
    const path = posix.normalize(asked)
    if (!path.startsWith('ui/')) return TunnelAnswers.text(404, 'Not found.')
    try {
      const file = (await this.screens()).get(path)
      return file ? DevScreens.file(path, file) : TunnelAnswers.text(404, 'Not found.')
    } catch (error) {
      if (error instanceof CliError) return TunnelAnswers.text(500, error.message)
      return TunnelAnswers.text(404, 'Not found.')
    }
  }

  private screens(): Promise<Map<string, Uint8Array>> {
    this.built ??= new AppFiles().list(this.dir).then((files) => this.builder.build(files))
    return this.built
  }

  private static file(path: string, body: Uint8Array): TunnelAnswer {
    return TunnelAnswers.bytes(200, contentTypeOf(path), body)
  }
}
