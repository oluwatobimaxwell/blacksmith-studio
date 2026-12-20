import type { ServerResponse } from 'node:http'
import type { AppRoute } from './app-route.js'
import { RouteRefusal } from './route-refusal.js'
import type { StudioRequest } from './studio-request.js'
import { readJson, sendJson } from './utils/index.js'

/** The app's routes, matched by method and path. */
export class AppRoutes {
  constructor(private readonly routes: AppRoute[]) {}

  /** The request answered by the route it matches; false when none does. */
  async answer(request: StudioRequest, response: ServerResponse): Promise<boolean> {
    for (const route of this.routes) {
      const params = route.method === request.method ? AppRoutes.paramsOf(route.path, request.path) : null
      if (!params) continue
      const body = request.method === 'GET' ? undefined : await readJson(request.incoming)
      try {
        const answer = await route.run({ request, params, body })
        if (answer === undefined) response.writeHead(204).end()
        else sendJson(response, 200, answer)
      } catch (error) {
        if (!(error instanceof RouteRefusal)) throw error
        sendJson(response, error.status, { detail: error.detail })
      }
      return true
    }
    return false
  }

  /** The path's named parts when it matches the pattern, else null. */
  static paramsOf(pattern: string, path: string): Record<string, string> | null {
    const wanted = AppRoutes.partsOf(pattern)
    const given = AppRoutes.partsOf(path)
    if (wanted.length !== given.length) return null
    const params: Record<string, string> = {}
    for (const [index, part] of wanted.entries()) {
      const value = given[index] ?? ''
      if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(value)
      else if (part !== value) return null
    }
    return params
  }

  /** A path's parts, split on "/", with empty ones left out. */
  private static partsOf(path: string): string[] {
    return path.split('/').filter(Boolean)
  }
}
