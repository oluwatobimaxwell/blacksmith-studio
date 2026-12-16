import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, IconButton, Text } from '@blacksmith/ui-kit'

interface Props {
  /** The tabs between the plain chats and the code's. */
  tabs: ReactNode
  onNew: () => void
  isStarting: boolean
  /** Under the tabs: narrowing the list. */
  search: ReactNode
  /** The chats, scrolled on their own. */
  children: ReactNode
}

/** Under the sidebar's head: the tabs with a new chat at their end, a search, and the person's recent chats. */
export function ChatsSidebarBody({ tabs, onNew, isStarting, search, children }: Props) {
  return (
    <>
      <Flex align="center" h="36px" mx="md" flexShrink={0} borderBottomWidth="1px" borderColor="border.subtle">
        <Box flex={1} h="full">
          {tabs}
        </Box>
        <IconButton
          aria-label="New chat"
          icon={<Plus size={15} />}
          variant="ghost"
          size="xs"
          isLoading={isStarting}
          onClick={onNew}
        />
      </Flex>
      <Box px="sm" pt="sm" pb="xs" flexShrink={0}>
        {search}
      </Box>
      <Text variant="eyebrow" px="md" pt="md" pb="xs" flexShrink={0}>
        Recents
      </Text>
      <Box flex={1} minH={0} overflowY="auto" px="xs" pb="sm">
        {children}
      </Box>
    </>
  )
}
