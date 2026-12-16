import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Menu, MenuButton, MenuItem, MenuList, Text } from '@blacksmith/ui-kit'
import { usePickerKeys } from './use-picker-keys'

interface Props<T> {
  items: readonly T[]
  keyOf: (item: T) => string
  renderItem: (item: T) => ReactNode
  onPick: (item: T) => void
  onDismiss: () => void
  /** What the open list says when nothing matches. */
  emptyText: string
  /** Narrowing it resets the highlight to the first item. */
  query: string
}

/**
 * A list over a text field, opened by what is typed in it (`@` for a
 * teammate, `/` for a skill): picked with the arrows and Enter, or a click.
 */
export function PickerMenu<T>({ items, keyOf, renderItem, onPick, onDismiss, emptyText, query }: Props<T>) {
  const { active, setActive } = usePickerKeys({
    count: items.length,
    resetOn: query,
    onPick: (index) => {
      const picked = items[index]
      if (picked) onPick(picked)
    },
    onDismiss,
  })

  return (
    <Menu
      isOpen
      autoSelect={false}
      closeOnBlur={false}
      closeOnSelect={false}
      onClose={onDismiss}
      placement="top-start"
      offset={[0, 4]}
    >
      <MenuButton as="span" tabIndex={-1} display="block" height={0} pointerEvents="none" aria-hidden />
      <MenuList minW="280px" maxH="320px" overflowY="auto" autoFocus={false}>
        {items.length === 0 ? (
          <Box px="14px" py="8px">
            <Text fontSize="12px" color="ink.muted">
              {emptyText}
            </Text>
          </Box>
        ) : (
          items.map((item, idx) => (
            <MenuItem
              key={keyOf(item)}
              onMouseEnter={() => setActive(idx)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onPick(item)
              }}
              bg={idx === active ? 'surface.subtle' : undefined}
            >
              {renderItem(item)}
            </MenuItem>
          ))
        )}
      </MenuList>
    </Menu>
  )
}
