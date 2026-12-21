/** The longest route a screen may have Studio keep. */
const LONGEST_ROUTE = 2000

/** Why a route was not kept. */
export const APP_ROUTE_REFUSED = 'A route to keep is a path in the app, such as "/tickets/t1".'

/** The route a screen asked to keep, or null where it is not a path in the app. */
export function appRouteOf(params: unknown): string | null {
  const route = (params as { route?: unknown } | null)?.route
  return typeof route === 'string' && route.startsWith('/') && route.length <= LONGEST_ROUTE && !/[\s#]/.test(route)
    ? route
    : null
}

/** A tab's page, on `route` where it opens on one of the app's routes, as its fragment says. */
export function onRoute(src: string, route: string): string {
  const hash = src.indexOf('#')
  return hash === -1 || !route ? src : `${src.slice(0, hash)}#${route}`
}
