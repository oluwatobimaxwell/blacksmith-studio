import { useLocation } from 'react-router-dom'

/** The tab whose route the address is on. Off all of them it is the
 *  first, so a strip always has one picked, unless `strict` asks for none. */
export function useActiveRouteTab(hrefs: readonly string[], { strict = false } = {}): string | undefined {
  const { pathname } = useLocation()
  const match = hrefs.find((href) => pathname.startsWith(href))
  return strict ? match : (match ?? hrefs[0])
}
