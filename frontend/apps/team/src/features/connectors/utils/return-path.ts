/** The page to come back to after signing in: this one, as the team app routes it. */
export function returnPath(location: { pathname: string; search: string }): string {
  return `${location.pathname}${location.search}`
}
