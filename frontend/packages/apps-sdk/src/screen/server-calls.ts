import type { HttpMethod } from '../protocol/http-method.js'
import type { StudioTransport } from '../api/studio-transport.js'

/** Calls to the app's own backend from a screen, through Studio, as the person using it: `get('hello')` reaches the
 *  backend's `/hello`. */
export class ServerCalls {
  constructor(private readonly send: StudioTransport) {}

  get<T = unknown>(path: string) {
    return this.call<T>('GET', path)
  }

  post<T = unknown>(path: string, body?: unknown) {
    return this.call<T>('POST', path, body)
  }

  patch<T = unknown>(path: string, body?: unknown) {
    return this.call<T>('PATCH', path, body)
  }

  private call<T>(method: HttpMethod, path: string, body?: unknown) {
    return this.send(method, `server/${path.replace(/^\/+/, '')}`, body) as Promise<T>
  }
}
