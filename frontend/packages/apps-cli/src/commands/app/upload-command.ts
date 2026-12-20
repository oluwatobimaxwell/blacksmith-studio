import type { Args } from '../../core/args.js'
import { CliError } from '../../core/cli-error.js'
import { inSandbox } from '../../core/sandbox.js'
import { Credentials } from '../../studio/api/credentials.js'
import { ReviewedUpload } from '../../studio/upload/reviewed-upload.js'
import type { Review } from '../../studio/upload/review.js'
import type { Command } from '../command.js'
import { Output } from '../../core/output.js'
import { ReviewPrinter } from './review-printer.js'

export class UploadCommand implements Command {
  readonly name = 'upload'
  readonly usage = 'upload [folder] [--grant <scope>]... [--grant-optional]'
  readonly summary = 'Bundle the app and add it, or its new version, to the workspace.'

  constructor(
    private readonly credentials = new Credentials(),
    private readonly out = new Output(),
  ) {}

  async run(args: Args): Promise<void> {
    if (inSandbox()) {
      throw new CliError(
        "Apps aren't uploaded from a Studio chat: Studio saves this app's code after each reply and publishes it from Studio.",
      )
    }
    const { saved, upload, id, review } = await ReviewedUpload.of(args.positionals[0], this.credentials)
    const granted = UploadCommand.granted(review, args)
    new ReviewPrinter(this.out).print(review, granted)
    await upload.add(id, [...granted])
    this.out.line(`Added ${review.name} ${review.version} to ${saved.workspace.name}.`)
  }

  /** The optional permissions to grant: those named with `--grant`, or every one with `--grant-optional`. Required
   *  ones come with adding it. */
  private static granted(review: Review, args: Args): Set<string> {
    const optional = review.permissions.filter((each) => each.is_optional).map((each) => each.scope)
    if (args.has('grant-optional')) return new Set(optional)
    const named = args.all('grant')
    const unknown = named.filter((scope) => !optional.includes(scope))
    if (unknown.length > 0) {
      throw new CliError(
        `${unknown.join(', ')} is not an optional permission of this app. It asks for: ${optional.join(', ') || 'none'}.`,
      )
    }
    return new Set(named)
  }
}
