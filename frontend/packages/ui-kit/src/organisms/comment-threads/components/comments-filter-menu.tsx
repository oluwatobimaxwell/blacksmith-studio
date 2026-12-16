import { ListFilter } from 'lucide-react'
import { IconButton } from '../../../atoms/icon-button'
import { Menu, MenuButton, MenuItemOption, MenuList, MenuOptionGroup } from '../../../atoms/menu'
import { COMMENTS_FILTERS } from '../utils/comments-filters'
import type { CommentsFilter } from '../types'

/** Which comments the panel lists: open, resolved or all, each with how many. */
export function CommentsFilterMenu({
  filter,
  counts,
  onFilter,
}: {
  filter: CommentsFilter
  counts: Record<CommentsFilter, number>
  onFilter: (filter: CommentsFilter) => void
}) {
  return (
    <Menu placement="bottom-end">
      <MenuButton
        as={IconButton}
        aria-label="Filter comments"
        icon={<ListFilter size={15} aria-hidden />}
        size="xs"
        variant="ghost"
        color={filter === 'open' ? 'ink.faint' : 'ink'}
        _hover={{ color: 'ink' }}
      />
      <MenuList minW="180px">
        <MenuOptionGroup type="radio" value={filter} onChange={(next) => onFilter(next as CommentsFilter)}>
          {COMMENTS_FILTERS.map((each) => (
            <MenuItemOption key={each.value} value={each.value} fontSize="13px">
              {each.label} ({counts[each.value]})
            </MenuItemOption>
          ))}
        </MenuOptionGroup>
      </MenuList>
    </Menu>
  )
}
