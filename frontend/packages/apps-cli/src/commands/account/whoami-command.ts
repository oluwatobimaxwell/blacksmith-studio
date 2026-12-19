import { Credentials } from '../../studio/api/credentials.js'
import type { Command } from '../command.js'
import { Output } from '../../core/output.js'
import { SignedIn } from '../../studio/api/signed-in.js'

interface Me {
  person: string
  workspace: { name: string }
  key: string
}

export class WhoamiCommand implements Command {
  readonly name = 'whoami'
  readonly usage = 'whoami'
  readonly summary = 'Who the CLI is signed in as, and where.'

  constructor(
    private readonly credentials = new Credentials(),
    private readonly out = new Output(),
  ) {}

  async run(): Promise<void> {
    const { saved, api } = await SignedIn.load(this.credentials)
    const me = await api.call<Me>('GET', 'apps/developer/me/')
    this.out.line(`${me.person}, in ${me.workspace.name}, at ${saved.server}.`)
  }
}
