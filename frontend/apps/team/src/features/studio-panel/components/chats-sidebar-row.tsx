import type { ReactNode } from 'react'
import { MoreHorizontal, Trash2 } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { ActionMenu, Flex, IconButton, Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  /** The chat the studio shows now. */
  isCurrent: boolean
  /** Before the title, such as how the chat stands. */
  start?: ReactNode
  /** After the title, given way to by the menu on hover. */
  end?: ReactNode
  /** The menu stays shown, not only on hover. */
  isMenuPinned: boolean
  onOpen: () => void
  onDelete: () => void
}

/** One chat in the sidebar, on one line: its title between what comes before and after it, and its menu. */
export function ChatsSidebarRow({ title, isCurrent, start, end, isMenuPinned, onOpen, onDelete }: Props) {
  return (
    <Flex
      role="group"
      tabIndex={0}
      aria-current={isCurrent || undefined}
      align="center"
      gap="sm"
      h="34px"
      pl="sm"
      pr="4px"
      borderRadius="md"
      cursor="pointer"
      bg={isCurrent ? 'surface.raised' : undefined}
      _hover={{ bg: 'surface.raised' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus', outlineOffset: '-2px' }}
      transition="background-color 120ms ease"
      onClick={onOpen}
      onKeyDown={(event) => event.key === 'Enter' && onOpen()}
    >
      {start}
      <Text
        fontSize="13.5px"
        color={isCurrent ? 'ink' : 'ink.secondary'}
        fontWeight={isCurrent ? 500 : 400}
        noOfLines={1}
        flex={1}
        minW={0}
        title={title}
      >
        {title}
      </Text>
      {end && (
        <Box flexShrink={0} px="xs" _groupHover={{ display: 'none' }} _groupFocusWithin={{ display: 'none' }}>
          {end}
        </Box>
      )}
      <Box
        flexShrink={0}
        display={isMenuPinned ? 'block' : 'none'}
        _groupHover={{ display: 'block' }}
        _groupFocusWithin={{ display: 'block' }}
        onClick={(event) => event.stopPropagation()}
      >
        <ActionMenu
          placement="bottom-end"
          items={[{ label: 'Delete', icon: <Trash2 size={14} />, isDanger: true, onClick: onDelete }]}
          trigger={
            <IconButton
              aria-label="More for this chat"
              icon={<MoreHorizontal size={15} />}
              variant="ghost"
              size="xs"
              color="ink.muted"
            />
          }
        />
      </Box>
    </Flex>
  )
}
