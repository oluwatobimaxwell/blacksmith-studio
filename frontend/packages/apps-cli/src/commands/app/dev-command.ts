import type { Args } from '../../core/args.js'
import { AppProject } from '../../project/app-project.js'
import { CliError } from '../../core/cli-error.js'
import { DevSession } from '../../dev/session/dev-session.js'
import { Credentials } from '../../studio/api/credentials.js'
import { DevInstalls } from '../../studio/dev-installs.js'
import { SignedIn } from '../../studio/api/signed-in.js'
import type { Command } from '../command.js'
import { Output } from '../../core/output.js'

export class DevCommand implements Command {
  readonly name = 'dev'
  readonly usage = 'dev [folder] [--remove]'
  readonly summary = 'Run the app from this folder in Studio, as you change it. --remove takes it out of Studio.'

  constructor(
    private readonly credentials = new Credentials(),
    private readonly out = new Output(),
  ) {}

  async run(args: Args): Promise<void> {
    const { saved, api } = await SignedIn.load(this.credentials)
    const project = await AppProject.open(args.positionals[0])
    if (args.has('remove')) {
      await new DevInstalls(api).remove(project.manifest.id)
      this.out.line(`Took ${project.manifest.name ?? project.manifest.id} out of ${saved.workspace.name}.`)
      return
    }
    const why = await new DevSession(project, saved, this.out).run()
    if (why) throw new CliError(why)
  }
}
