import { Box } from '@chakra-ui/react'
import { ActionMenu, type ActionMenuItem } from '@blacksmith/ui-kit'

interface Props {
  at: { x: number; y: number } | null
  items: ActionMenuItem[]
  close: () => void
}

/** The right-click menu, opened where the board was clicked. */
export function BoardContextMenu({ at, items, close }: Props) {
  if (!at) return null
  return (
    <ActionMenu
      isOpen
      onClose={close}
      placement="bottom-start"
      trigger={<Box position="absolute" left={`${at.x}px`} top={`${at.y}px`} w="1px" h="1px" />}
      items={items}
    />
  )
}
