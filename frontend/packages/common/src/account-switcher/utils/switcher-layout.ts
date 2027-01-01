import type { PlacementWithLogical } from '@chakra-ui/react'

/** Where the account popup opens from its trigger, and the side the workspace list opens on beside it: up and to the
 *  right from the sidebar's foot, out to the right from a rail, and down from a top bar's right corner with the list
 *  to its left, so neither leaves the screen. */
export function switcherLayout({ isCollapsed, isInTopBar }: { isCollapsed: boolean; isInTopBar: boolean }): {
  placement: PlacementWithLogical
  listSide: { left?: string; right?: string }
} {
  if (isInTopBar) return { placement: 'bottom-end', listSide: { right: 'calc(100% + 8px)' } }
  return { placement: isCollapsed ? 'right-end' : 'top-start', listSide: { left: 'calc(100% + 8px)' } }
}
