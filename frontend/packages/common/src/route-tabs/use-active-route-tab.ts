import { usePlace } from '../place'

/** The tab whose route the address is on: the place's, so tabs on a page kept in a `PlaceScope` (the studio's Tickets
 *  tab) follow it. Off all of them it is the first, so a strip always has one picked, unless `strict` asks for none. */
export function useActiveRouteTab(hrefs: readonly string[], { strict = false } = {}): string | undefined {
  const { pathname } = usePlace()
  const match = hrefs.find((href) => pathname.startsWith(href))
  return strict ? match : (match ?? hrefs[0])
}
