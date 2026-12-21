/** The route a frame starts on: the one Studio names in its address's fragment, `#/cards/milestone`; `/` without. */
export function startRoute(hash: string = window.location.hash): string {
  const route = decodeURI(hash.slice(1))
  return route.startsWith('/') ? route : '/'
}
