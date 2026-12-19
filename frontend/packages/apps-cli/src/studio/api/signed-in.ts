import { CliError } from '../../core/cli-error.js'
import { Credentials, type SavedSignIn } from './credentials.js'
import { StudioApi } from './studio-api.js'

/** The saved sign-in, and Studio's API as it, for commands that need one. */
export class SignedIn {
  static async load(credentials = new Credentials()): Promise<{ saved: SavedSignIn; api: StudioApi }> {
    const saved = await credentials.load()
    if (!saved) throw new CliError('You are not signed in: run `blacksmith-apps login --server <address>` first.')
    return { saved, api: new StudioApi(saved.server, saved.key) }
  }
}
