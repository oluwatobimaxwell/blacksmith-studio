import { VStack } from '@chakra-ui/react'
import { SearchRow } from '@/shared/search'
import type { RailEntry } from '@/shared/components/studio-frame'
import { useSidebarPageRows } from './hooks/use-sidebar-page-rows'
import { SidebarMoreRow } from './components/sidebar-more-row'
import { SidebarPageRow } from './components/sidebar-page-row'

/** Down the sidebar under New chat: search, then the first few pages, each current while it is open, and More with the
 *  rest. */
export function ProjectPageRows({ entries }: { entries: readonly RailEntry[] }) {
  const rows = useSidebarPageRows(entries)
  return (
    <VStack spacing="2px" align="stretch">
      <SearchRow />
      {rows.shown.map((row) => (
        <SidebarPageRow key={row.key} row={row} />
      ))}
      {rows.more.length > 0 && <SidebarMoreRow rows={rows.more} isActive={rows.isMoreActive} count={rows.moreCount} />}
    </VStack>
  )
}
