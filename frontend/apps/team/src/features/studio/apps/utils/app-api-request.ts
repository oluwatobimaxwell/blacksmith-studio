/** The bridge method a screen calls Studio's API with. */
export const APP_API_METHOD = 'studio/request'

/** A call a screen asks Studio to make for it: a method and a path under the app's dated API. */
export interface AppApiRequest {
  method: 'GET' | 'POST' | 'PATCH'
  /** Under the app's dated API, such as "tickets/", "tickets/<id>/" or "artifacts/?format=doc". */
  path: string
  body?: unknown
}

/** Which app a tab is, for calling Studio's API as it: its installation, and the API date its manifest names. */
export interface AppApiTarget {
  installationId: string
  studioApi: string
}

const METHODS = new Set(['GET', 'POST', 'PATCH'])

/** Where a call goes, or null where its path would leave the app's dated API, however it is written. */
export function appApiUrl(apiUrl: string, studioApi: string, path: string): string | null {
  const root = new URL(`/api/apps/${studioApi}/`, apiUrl)
  const url = new URL(path, root)
  return url.origin === root.origin && url.pathname.startsWith(root.pathname) && url.pathname !== root.pathname
    ? url.toString()
    : null
}

/** A screen's request as Studio will make it, or null where it names another method or something other than a path. */
export function appApiRequestOf(params: unknown): AppApiRequest | null {
  if (!params || typeof params !== 'object') return null
  const { method, path, body } = params as Partial<AppApiRequest>
  if (!method || !METHODS.has(method) || typeof path !== 'string' || !path || path.startsWith('/')) return null
  return { method, path, body }
}
