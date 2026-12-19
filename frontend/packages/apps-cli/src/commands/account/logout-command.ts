import { Credentials } from '../../studio/api/credentials.js'
import { StudioApi } from '../../studio/api/studio-api.js'
import type { Command } from '../command.js'
import { Output } from '../../core/output.js'

export class LogoutCommand implements Command {
  readonly name = 'logout'
  readonly usage = 'logout'
  readonly summary = 'Sign out, and forget the key in Studio too.'

  constructor(
    private readonly credentials = new Credentials(),
    private readonly out = new Output(),
  ) {}

  async run(): Promise<void> {
    const saved = await this.credentials.load()
    if (!saved) {
      this.out.line('You are not signed in.')
      return
    }
    await new StudioApi(saved.server, saved.key).call('DELETE', 'apps/developer/me/').catch(() => undefined)
    await this.credentials.clear()
    this.out.line('Signed out.')
  }
}
