import { AppProject } from '../../project/app-project.js'
import { BundleBuilder } from '../../bundle/bundle-builder.js'
import { BundleUpload } from './bundle-upload.js'
import { Credentials, type SavedSignIn } from '../api/credentials.js'
import type { Review } from './review.js'
import { SignedIn } from '../api/signed-in.js'

/** An app's folder bundled, put in Studio's bucket and reviewed, in the signed-in workspace: what `check` shows and
 *  `upload` then adds. */
export class ReviewedUpload {
  private constructor(
    readonly saved: SavedSignIn,
    readonly upload: BundleUpload,
    readonly id: string,
    readonly review: Review,
  ) {}

  static async of(folder: string | undefined, credentials = new Credentials()): Promise<ReviewedUpload> {
    const { saved, api } = await SignedIn.load(credentials)
    const bundle = await new BundleBuilder().build(await AppProject.open(folder))
    const upload = new BundleUpload(api, saved.workspace.id)
    const id = await upload.put(bundle)
    return new ReviewedUpload(saved, upload, id, await upload.review(id))
  }
}
