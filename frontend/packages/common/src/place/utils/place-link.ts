import type { Place } from './place'

/** What a sidebar row opens: the address, or, for pages kept in place, a move there. */
export function placeLink(place: Place, href: string): string | (() => void) {
  return place.inPlace ? () => place.go(href) : href
}
