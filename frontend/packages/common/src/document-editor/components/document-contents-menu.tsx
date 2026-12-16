import { ListTree } from 'lucide-react'
import { Button, Menu, MenuButton, MenuItem, MenuList, Text } from '@blacksmith/ui-kit'
import type { DocumentOutlineItem } from '../types'

interface DocumentContentsMenuProps {
  items: DocumentOutlineItem[]
  activeId: string | null
  onSelect: (id: string) => void
}

/** The outline, folded into the header where there is no room for it beside the page. */
export function DocumentContentsMenu({ items, activeId, onSelect }: DocumentContentsMenuProps) {
  return (
    <Menu placement="bottom-end">
      <MenuButton
        as={Button}
        variant="ghost"
        size="xs"
        leftIcon={<ListTree size={14} aria-hidden />}
        display={{ base: 'inline-flex', lg: 'none' }}
      >
        Contents
      </MenuButton>
      <MenuList>
        {items.map((item) => (
          <MenuItem
            key={item.id}
            onClick={() => onSelect(item.id)}
            aria-current={item.id === activeId ? 'location' : undefined}
          >
            <Text fontSize="13px" fontWeight={item.id === activeId ? 600 : 400}>
              {item.label}
            </Text>
          </MenuItem>
        ))}
      </MenuList>
    </Menu>
  )
}
