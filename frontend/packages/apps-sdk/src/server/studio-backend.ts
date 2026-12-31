import { AppEmail } from './app-email.js'
import { AppFiles } from './app-files.js'
import { AppStorage } from './app-storage.js'
import { PersonApi } from './person-api.js'
import { StudioClient } from './studio-client.js'

/** Where a backend reaches Studio, and the secret it does so with, as Studio starts it. */
export interface BackendEnv {
  STUDIO_URL?: string
  STUDIO_APP_TOKEN?: string
}

/** What an app's backend holds of Studio for itself: its storage, files and email, and Studio's API as a person, from
 *  the token a request brings. */
export class StudioBackend {
  readonly storage: AppStorage
  readonly files: AppFiles
  /** Email sent as no one, for mail no person's request started, such as a reminder on a timer. */
  readonly email: AppEmail

  constructor(
    private readonly studioUrl: string,
    private readonly studioApi: string,
    secret: string,
  ) {
    const own = new StudioClient(new URL('/api/apps/backend/', studioUrl).href, `AppBackend ${secret}`)
    this.storage = new AppStorage(own)
    this.files = new AppFiles(own)
    this.email = new AppEmail(own)
  }

  /** From the environment Studio starts the backend with. */
  static fromEnv(studioApi: string, env: BackendEnv = process.env) {
    if (!env.STUDIO_URL || !env.STUDIO_APP_TOKEN) {
      throw new Error('STUDIO_URL and STUDIO_APP_TOKEN are not set: Studio sets them when it runs the backend.')
    }
    return new StudioBackend(env.STUDIO_URL, studioApi, env.STUDIO_APP_TOKEN)
  }

  asPerson(token: string) {
    return new PersonApi(this.studioUrl, this.studioApi, token)
  }
}
