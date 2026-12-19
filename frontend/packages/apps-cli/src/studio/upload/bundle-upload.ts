import type { BuiltBundle } from '../../bundle/built-bundle.js'
import { CliError } from '../../core/cli-error.js'
import type { Review } from './review.js'
import type { StudioApi } from '../api/studio-api.js'

interface UploadGrant {
  upload_id: string
  put_url: string
  headers: Record<string, string>
}

/** A bundle put straight into Studio's bucket, then reviewed and added, in the key's workspace. */
export class BundleUpload {
  constructor(
    private readonly api: StudioApi,
    private readonly workspaceId: string,
  ) {}

  private get apps(): string {
    return `organizations/${this.workspaceId}/apps/bundles/`
  }

  async put(bundle: BuiltBundle): Promise<string> {
    const grant = await this.api.call<UploadGrant>('POST', `${this.apps}upload/`, {
      name: bundle.name,
      size: bundle.bytes.byteLength,
    })
    const stored = await this.api.send(grant.put_url, { method: 'PUT', headers: grant.headers, body: bundle.bytes })
    if (!stored.ok) throw new CliError(`The bundle could not be stored (${stored.status}). Try again.`)
    return grant.upload_id
  }

  review(upload: string): Promise<Review> {
    return this.api.call<Review>('POST', `${this.apps}review/`, { upload })
  }

  add(upload: string, optional: string[]): Promise<unknown> {
    return this.api.call('POST', this.apps, { upload, optional })
  }
}
