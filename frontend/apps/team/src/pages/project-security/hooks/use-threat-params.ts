import { useStateParam } from '@/shared/hooks'
import { fixTabOf, PLACE_PARAM, TAB_PARAM, THREAT_PARAM, togglePlace } from '@/features/security'

/** What the security center shows, kept in the address so the page and its sidebar, drawn apart, read the same: the
 *  tab of threats, the place picked on the map, and the fix open in the drawer. */
export function useThreatParams() {
  const [tab] = useStateParam(TAB_PARAM, '')
  const [place, setPlace] = useStateParam(PLACE_PARAM, '')
  const [opened, setOpened] = useStateParam(THREAT_PARAM, '')
  return {
    tab: fixTabOf(tab),
    place: place || null,
    /** Picks a place on the map, or puts it down again when it is picked already. */
    pick: (id: string | null) => setPlace(togglePlace(place, id)),
    /** The key of the fix open in the drawer; empty with none. */
    opened,
    close: () => setOpened(''),
  }
}
