import type { IncomingMessage } from 'node:http'
import type { PersonApi } from './person-api.js'
import type { StudioBackend } from './studio-backend.js'

/** A request Studio passed on from a screen or the agent, with who it came from: the person, their project, and
 *  Studio's API as them. */
export class StudioRequest {
  private api?: PersonApi

  private constructor(
    readonly incoming: IncomingMessage,
    /** The path under the app's `server/`, as the screen asked for it: "/hello" for "server/hello". */
    readonly path: string,
    readonly token: string,
    readonly projectId: string,
    readonly personId: string,
    /** The app's backend: its storage, files and AI. */
    readonly backend: StudioBackend,
  ) {}

  /** From the headers Studio adds; null for a request that did not come through Studio. */
  static of(incoming: IncomingMessage, path: string, backend: StudioBackend): StudioRequest | null {
    const token = StudioRequest.header(incoming, 'x-studio-token')
    if (!token) return null
    return new StudioRequest(
      incoming,
      path,
      token,
      StudioRequest.header(incoming, 'x-studio-project'),
      StudioRequest.header(incoming, 'x-studio-person'),
      backend,
    )
  }

  get method() {
    return this.incoming.method ?? 'GET'
  }

  /** Studio's API as the person. */
  get studio(): PersonApi {
    return (this.api ??= this.backend.asPerson(this.token))
  }

  private static header(incoming: IncomingMessage, name: string): string {
    const value = incoming.headers[name]
    return (Array.isArray(value) ? value[0] : value) ?? ''
  }
}
