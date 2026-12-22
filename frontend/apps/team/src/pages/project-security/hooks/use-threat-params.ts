import { useStateParam } from '@/shared/hooks'
import { fixTabOf, MAP_VIEW, PLACE_PARAM, TAB_PARAM, THREAT_PARAM, togglePlace } from '@/features/security'

/** What the security center shows, kept in the address so links and the chat open it as it was: the
 *  tab of threats or the map, whose threats are those to fix, the place picked on the map, and the fix open in the
 *  drawer. */
export function useThreatParams() {
  const [tab] = useStateParam(TAB_PARAM, '')
  const [place, setPlace] = useStateParam(PLACE_PARAM, '')
  const [opened, setOpened] = useStateParam(THREAT_PARAM, '')
  return {
    tab: fixTabOf(tab),
    isMap: tab === MAP_VIEW,
    place: place || null,
    /** Picks a place on the map, or puts it down again when it is picked already. */
    pick: (id: string | null) => setPlace(togglePlace(place, id)),
    /** The key of the fix open in the drawer; empty with none. */
    opened,
    close: () => setOpened(''),
  }
}
