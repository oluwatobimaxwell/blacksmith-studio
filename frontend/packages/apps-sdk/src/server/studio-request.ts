import type { IncomingMessage } from 'node:http'
import type { PersonApi } from './person-api.js'
import type { StudioBackend } from './studio-backend.js'
import { STUDIO_HEADERS } from './studio-headers.js'
import { headerOf, jsonOf } from './utils/index.js'

/** A request Studio passed on from a screen or the agent, with who it came from: the person, their project, and
 *  Studio's API as them. Its body is already read, as its signature was checked against it: use `body` or `json()`,
 *  not the incoming stream. */
export class StudioRequest {
  private api?: PersonApi

  private constructor(
    readonly incoming: IncomingMessage,
    /** The path under the app's `server/`, as the screen asked for it: "/hello" for "server/hello". */
    readonly path: string,
    readonly body: Buffer,
    readonly token: string,
    readonly projectId: string,
    readonly personId: string,
    /** The app's backend: its storage, files and email. */
    readonly backend: StudioBackend,
  ) {}

  /** From the headers Studio adds; null for a request that did not come through Studio. */
  static of(incoming: IncomingMessage, path: string, body: Buffer, backend: StudioBackend): StudioRequest | null {
    const token = headerOf(incoming, STUDIO_HEADERS.token)
    if (!token) return null
    return new StudioRequest(
      incoming,
      path,
      body,
      token,
      headerOf(incoming, STUDIO_HEADERS.project),
      headerOf(incoming, STUDIO_HEADERS.person),
      backend,
    )
  }

  get method() {
    return this.incoming.method ?? 'GET'
  }

  /** The body's JSON, or {} for none. */
  json(): unknown {
    return jsonOf(this.body)
  }

  /** Studio's API as the person. */
  get studio(): PersonApi {
    return (this.api ??= this.backend.asPerson(this.token))
  }
}
