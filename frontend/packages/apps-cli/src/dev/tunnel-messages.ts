/** What Studio sends the CLI down its dev websocket, and what the CLI answers with. */

/** Studio asking something of the app: one of its screen files (`screen`) or its backend (`server`). */
export interface TunnelRequest {
  type: 'request'
  id: string
  to: 'screen' | 'server'
  method: string
  /** Under the app's folder for a screen (`ui/index.html`); the backend's path, with any query, for a server. */
  path: string
  headers: Record<string, string>
  /** Base64. */
  body: string
}

/** Studio taking the dev install: what the local backend shows Studio, and the app's page. */
export interface TunnelReady {
  type: 'ready'
  installation: string
  app: string
  workspace: string
  token: string
  page: string
}

export type FromStudio = TunnelRequest | TunnelReady | { type: 'refused'; detail: string } | { type: 'replaced' }

/** The app's answer to a request: its body base64. */
export interface TunnelAnswer {
  status: number
  content_type: string
  body: string
}
