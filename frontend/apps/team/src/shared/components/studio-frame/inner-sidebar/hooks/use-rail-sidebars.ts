import { useMemo } from 'react'
import { useInnerSidebar } from '../inner-sidebar-context'
import type { RailEntry } from '../../utils/rail-entry'

/** What the rail's entries do to the inner sidebar: resting on one shows its page's sidebar while it is folded away,
 *  and opening a page with a sidebar keeps it open. */
export function useRailSidebars() {
  const fold = useInnerSidebar()
  const hover = fold?.hover
  const pin = fold?.pin
  const isCollapsed = fold?.isCollapsed ?? false
  return useMemo(
    () => ({
      hover: (entry: RailEntry) => hover?.(entry.sidebar ? entry.key : null),
      open: (entry: RailEntry) => {
        if (isCollapsed && entry.sidebar) pin?.()
      },
    }),
    [hover, pin, isCollapsed],
  )
}
