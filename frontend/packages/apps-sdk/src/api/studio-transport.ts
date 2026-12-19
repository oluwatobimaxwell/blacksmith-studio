import type { HttpMethod } from '../protocol/http-method.js'

/** How a call reaches Studio: from a screen over the bridge, from a backend over HTTP. It gives the answer's JSON,
 *  and throws `StudioError` for a failure. */
export type StudioTransport = (method: HttpMethod, path: string, body?: unknown) => Promise<unknown>
