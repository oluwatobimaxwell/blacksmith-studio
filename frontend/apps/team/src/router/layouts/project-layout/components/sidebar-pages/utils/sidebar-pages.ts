import type { RailEntry } from '@/shared/components/studio-frame'

/** The project's pages the sidebar lists: the rail's, less those at its foot (the studio itself and the settings) and
 *  those reached from elsewhere. */
export function sidebarPages(entries: readonly RailEntry[]): RailEntry[] {
  return entries.filter((entry) => !entry.isHidden && !entry.atFoot)
}
