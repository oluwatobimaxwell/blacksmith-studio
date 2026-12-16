import type { RailEntry } from './rail-entry'

/** How many tabs the bar along a phone's foot holds, More among them when the pages do not all fit. */
export const PHONE_RAIL_TABS = 5

/** A studio's pages as a phone's bar shows them: all of them when they fit, else the first four, the rest under More.
 *  Something only the rail's head or foot holds, such as the project or the account, always goes under More. More reads
 *  open while one of its pages is, and has something waiting while one of them does. */
export function phoneRail(entries: readonly RailEntry[], hasExtras: boolean) {
  const needsMore = hasExtras || entries.length > PHONE_RAIL_TABS
  const tabs = needsMore ? entries.slice(0, PHONE_RAIL_TABS - 1) : entries
  const more = needsMore ? entries.slice(PHONE_RAIL_TABS - 1) : []
  return {
    tabs,
    more,
    needsMore,
    isMoreActive: more.some((entry) => entry.isActive),
    hasWaiting: more.some((entry) => entry.mark || entry.badge),
  }
}
