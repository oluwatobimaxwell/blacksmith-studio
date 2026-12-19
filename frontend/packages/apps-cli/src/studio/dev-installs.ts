import type { StudioApi } from './api/studio-api.js'

/** The signed-in developer's dev installs in the key's workspace. */
export class DevInstalls {
  constructor(private readonly api: StudioApi) {}

  /** `dev --remove`: the dev install of the app, gone from the workspace. */
  async remove(appId: string): Promise<void> {
    await this.api.call('DELETE', `apps/developer/dev-installs/${encodeURIComponent(appId)}/`)
  }
}
