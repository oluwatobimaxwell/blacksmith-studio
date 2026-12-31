import { ApiCalls } from '../api/api-calls.js'
import type { StudioCalls } from '../api/studio-calls.js'
import type { AiAnswer, AiAsk } from './ai-types.js'
import { AppEmail } from './app-email.js'
import { StudioClient } from './studio-client.js'

// Its typed calls (`getTickets` and the rest) are given to each in its constructor.
export interface PersonApi extends StudioCalls {}

/** Studio's API as the person a request or tool call came from, under the app's dated API, as typed calls
 *  (`getTickets({ status: 'todo' })`): their token reaches only what the app was granted, in the one project. A
 *  failure throws `StudioError`. */
export class PersonApi {
  private readonly client: StudioClient
  /** Email sent as the person, and kept in the app's audit as theirs. */
  readonly email: AppEmail

  constructor(studioUrl: string, studioApi: string, token: string) {
    this.client = new StudioClient(new URL(`/api/apps/${studioApi}/`, studioUrl).href, `AppToken ${token}`)
    this.email = new AppEmail(this.client)
    Object.assign(
      this,
      ApiCalls.of((method, path, body) => this.client.call(method, path, body)),
    )
  }

  /** Asks Studio's model, charged to the workspace and named in its usage as this app. */
  ai(ask: AiAsk) {
    return this.client.call<AiAnswer>('POST', 'ai/messages/', ask)
  }
}
