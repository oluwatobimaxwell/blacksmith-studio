import { hostname } from 'node:os'
import { CliError } from '../../core/cli-error.js'
import type { SavedSignIn } from '../api/credentials.js'
import { StudioApi } from '../api/studio-api.js'
import type { SignInBegun, SignInCollected } from './sign-in-answers.js'

export interface SignInPrompt {
  show(begun: SignInBegun): void
}

/** Signing in by browser approval: Studio gives a short code, the person approves it in Studio for a workspace, and
 *  the CLI, polling, takes a key that only manages that workspace's apps. */
export class BrowserSignIn {
  constructor(
    private readonly api: StudioApi,
    private readonly prompt: SignInPrompt,
    private readonly wait = (ms: number) => new Promise((done) => setTimeout(done, ms)),
  ) {}

  async run(name = hostname()): Promise<SavedSignIn> {
    const begun = await this.api.call<SignInBegun>('POST', 'apps/developer/sign-ins/', { name })
    this.prompt.show(begun)
    const until = Date.now() + begun.expires_in * 1000
    while (Date.now() < until) {
      await this.wait(begun.interval * 1000)
      const collected = await this.api.call<SignInCollected>('POST', 'apps/developer/sign-ins/collect/', {
        device_code: begun.device_code,
      })
      if (collected.state === 'approved' && collected.workspace) {
        return { server: this.api.server, key: collected.key, workspace: collected.workspace }
      }
      if (collected.state === 'denied') throw new CliError('The sign-in was denied in Studio.')
      if (collected.state !== 'pending') break
    }
    throw new CliError('The code ran out before it was approved. Run `blacksmith-apps login` again.')
  }
}
