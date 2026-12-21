import { Ellipsis } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { NavItem, Popover, PopoverBody, PopoverContent, PopoverTrigger, Portal } from '@blacksmith/ui-kit'
import type { SidebarRow } from './project-rail/utils'
import { RowCount } from './row-count'
import { SidebarPageRow } from './sidebar-page-row'

/** How long the pointer may be off More and its list before the list shuts, to cross the gap between them. */
const CLOSE_DELAY_MS = 150

interface Props {
  rows: SidebarRow[]
  /** One of its pages is open. */
  isActive: boolean
  /** How many wait across its pages. */
  count: number
}

/** More, at the end of the sidebar's pages, showing the rest of them beside it while the pointer rests on it or it has
 *  focus, without taking the focus from where it is. */
export function SidebarMoreRow({ rows, isActive, count }: Props) {
  return (
    <Popover
      trigger="hover"
      placement="right-start"
      openDelay={0}
      closeDelay={CLOSE_DELAY_MS}
      autoFocus={false}
      isLazy
      gutter={6}
    >
      <PopoverTrigger>
        <NavItem
          role="button"
          tabIndex={0}
          w="full"
          tone="canvas"
          icon={<Ellipsis size={16} />}
          label="More"
          aria-label={count > 0 ? `More, ${count} waiting` : 'More'}
          isActive={isActive}
          badge={<RowCount count={count} />}
        />
      </PopoverTrigger>
      {/* In a portal, so the page beside the sidebar, drawn over it, does not take the pointer from the list. */}
      <Portal>
        <PopoverContent w="220px" borderColor="border.subtle" boxShadow="lg">
          <PopoverBody p="xs">
            <VStack spacing="2px" align="stretch">
              {rows.map((row) => (
                <SidebarPageRow key={row.key} row={row} />
              ))}
            </VStack>
          </PopoverBody>
        </PopoverContent>
      </Portal>
    </Popover>
  )
}
