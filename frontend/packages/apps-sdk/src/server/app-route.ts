import type { StudioRequest } from './studio-request.js'

export type RouteMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/** What a route is given: the request (with the app's backend on it), the path's named parts, and the JSON body,
 *  undefined for a GET. */
export interface RouteCall<Body = unknown> {
  request: StudioRequest
  /** Each `:name` in the route's path, as the request filled it in. */
  params: Record<string, string>
  body: Body
}

/** One of the app's own routes, which its screens call through `studio.server`: "/notes" or "/notes/:id". What `run`
 *  returns is answered as JSON; nothing returned answers 204. A `RouteRefusal` thrown answers its status and reason. */
export interface AppRoute<Body = unknown> {
  method: RouteMethod
  path: string
  run(call: RouteCall<Body>): unknown
}
