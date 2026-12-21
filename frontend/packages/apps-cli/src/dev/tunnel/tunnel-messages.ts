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
  /** Where Studio serves the screens, which the dev server is based at and its live updates reach the frame from. */
  screens: string
}

/** A frame's websocket to the dev server, relayed: opened (to a path under `ui/`, with the frame's query and the
 *  subprotocol it asked for), a message on it, or closed. Studio's id for it names it both ways. */
export type SocketFromStudio =
  | { type: 'socket-open'; id: string; path: string; protocol: string }
  | { type: 'socket'; id: string; data: string }
  | { type: 'socket-close'; id: string }

export type SocketToStudio = { type: 'socket'; id: string; data: string } | { type: 'socket-close'; id: string }

export type FromStudio =
  TunnelRequest | TunnelReady | SocketFromStudio | { type: 'refused'; detail: string } | { type: 'replaced' }

/** The app's answer to a request: its body base64. */
export interface TunnelAnswer {
  status: number
  content_type: string
  body: string
}
