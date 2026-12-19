import type { Args } from '../../core/args.js'
import { CliError } from '../../core/cli-error.js'
import { Browser } from '../../studio/sign-in/browser.js'
import { BrowserSignIn } from '../../studio/sign-in/browser-sign-in.js'
import { Credentials } from '../../studio/api/credentials.js'
import { StudioApi } from '../../studio/api/studio-api.js'
import type { Command } from '../command.js'
import { Output } from '../../core/output.js'

export class LoginCommand implements Command {
  readonly name = 'login'
  readonly usage = 'login --server <address> [--no-browser]'
  readonly summary = 'Sign in by approving a code in Studio.'

  constructor(
    private readonly credentials = new Credentials(),
    private readonly out = new Output(),
  ) {}

  async run(args: Args): Promise<void> {
    const server = args.flag('server') ?? process.env.BLACKSMITH_STUDIO_URL ?? (await this.credentials.load())?.server
    if (!server)
      throw new CliError("Give Studio's address: `blacksmith-apps login --server https://studio.example.com`.")
    const signIn = new BrowserSignIn(new StudioApi(server), {
      show: (begun) => {
        this.out.line(`Your code: ${begun.user_code}`)
        this.out.line(`Approve it in Studio: ${begun.verification_url}`)
        this.out.line('Waiting for approval...')
        if (!args.has('no-browser')) Browser.open(begun.verification_url)
      },
    })
    const saved = await signIn.run()
    await this.credentials.save(saved)
    this.out.line(`Signed in to ${saved.workspace.name}.`)
  }
}
