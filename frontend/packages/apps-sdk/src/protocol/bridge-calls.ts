import type { HttpMethod } from './http-method.js'

/** A screen's call to Studio's API: a method and a path under the app's dated API. Studio takes GET, POST and
 *  PATCH, and passes PUT and DELETE on to the app's own backend, under `server/`. */
export interface ApiRequest {
  method: HttpMethod
  /** Under the app's dated API, such as "tickets/", "tickets/<id>/" or "artifacts/?format=doc". */
  path: string
  body?: unknown
}

/** A call to one of the app's tools, from a screen or the agent. */
export interface ToolCall {
  name: string
  arguments: Record<string, unknown>
}

const METHODS = new Set(['GET', 'POST', 'PATCH'])
const SERVER_METHODS = new Set([...METHODS, 'PUT', 'DELETE'])
const SERVER = 'server/'

/** A screen's request as Studio will make it, or null where it names another method or something other than a
 *  relative path. */
export function apiRequestOf(params: unknown): ApiRequest | null {
  if (!params || typeof params !== 'object') return null
  const { method, path, body } = params as Partial<ApiRequest>
  if (typeof path !== 'string' || !path || path.startsWith('/')) return null
  const methods = path.startsWith(SERVER) ? SERVER_METHODS : METHODS
  if (!method || !methods.has(method)) return null
  return { method, path, body }
}

/** The tool call asked for, with none given as empty arguments, or null where it names no tool. */
export function toolCallOf(params: unknown): ToolCall | null {
  if (!params || typeof params !== 'object') return null
  const { name, arguments: args } = params as { name?: unknown; arguments?: unknown }
  if (typeof name !== 'string' || !name) return null
  return {
    name,
    arguments: args && typeof args === 'object' && !Array.isArray(args) ? (args as Record<string, unknown>) : {},
  }
}
