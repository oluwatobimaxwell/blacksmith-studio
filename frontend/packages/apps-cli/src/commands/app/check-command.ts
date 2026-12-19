import type { Args } from '../../core/args.js'
import { Credentials } from '../../studio/api/credentials.js'
import { ReviewedUpload } from '../../studio/upload/reviewed-upload.js'
import type { Command } from '../command.js'
import { Output } from '../../core/output.js'
import { ReviewPrinter } from './review-printer.js'

export class CheckCommand implements Command {
  readonly name = 'check'
  readonly usage = 'check [folder]'
  readonly summary = 'Bundle the app and have Studio review it, adding nothing.'

  constructor(
    private readonly credentials = new Credentials(),
    private readonly out = new Output(),
  ) {}

  async run(args: Args): Promise<void> {
    const reviewed = await ReviewedUpload.of(args.positionals[0], this.credentials)
    new ReviewPrinter(this.out).print(reviewed.review)
    this.out.line(`Studio would add it to ${reviewed.saved.workspace.name}. Run \`upload\` to add it.`)
  }
}
