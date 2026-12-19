import type { AiAnswer, AiAsk } from './ai-types.js'
import { StudioClient } from './studio-client.js'

/** Studio's API as the person a request or tool call came from, under the app's dated API: their token reaches only
 *  what the app was granted, in the one project. */
export class PersonApi {
  private readonly client: StudioClient

  constructor(studioUrl: string, studioApi: string, token: string) {
    this.client = new StudioClient(new URL(`/api/apps/${studioApi}/`, studioUrl).href, `AppToken ${token}`)
  }

  get<T = unknown>(path: string) {
    return this.client.call<T>('GET', path)
  }

  post<T = unknown>(path: string, body: unknown) {
    return this.client.call<T>('POST', path, body)
  }

  patch<T = unknown>(path: string, body: unknown) {
    return this.client.call<T>('PATCH', path, body)
  }

  /** Every row of a list, such as "tickets/", across its pages. */
  all<T = unknown>(path: string) {
    return this.client.all<T>(path)
  }

  /** Asks Studio's model, charged to the workspace and named in its usage as this app. */
  ai(ask: AiAsk) {
    return this.client.call<AiAnswer>('POST', 'ai/messages/', ask)
  }
}
