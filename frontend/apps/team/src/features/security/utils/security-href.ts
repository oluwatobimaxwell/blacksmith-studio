import type { FixTab } from './fix-tabs'
import { THREAT_PARAM } from './threat-ref'

/** The search param the tab of the threats list is kept in. */
export const TAB_PARAM = 'tab'
/** The search param the place picked on the map is kept in. */
export const PLACE_PARAM = 'place'
/** What the tab param holds while the map is shown, in place of a list of threats. */
export const MAP_VIEW = 'map'

interface SecurityPlace {
  tab: FixTab
  place: string | null
  /** The fix open in the drawer, by its key. */
  threat?: string
  /** The map shown, with the threats to fix under it. */
  isMap?: boolean
}

/** The security center's address showing a tab of threats or the map, at a place on the map, with a fix open: the
 *  defaults, the To fix tab across the project with nothing open, are left out of it. */
export function securityHref(base: string, { tab, place, threat, isMap = false }: SecurityPlace): string {
  const params = new URLSearchParams()
  if (isMap) params.set(TAB_PARAM, MAP_VIEW)
  else if (tab !== 'open') params.set(TAB_PARAM, tab)
  if (place) params.set(PLACE_PARAM, place)
  if (threat) params.set(THREAT_PARAM, threat)
  const query = params.toString()
  return query ? `${base}?${query}` : base
}
