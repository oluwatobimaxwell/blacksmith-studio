import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { NavItem, Text } from '@blacksmith/ui-kit'

interface Props {
  /** What it lists, with the switch between the plain chats and the code's. */
  tabs: ReactNode
  onNew: () => void
  /** The project's pages, under New chat. */
  pages: ReactNode
  /** Under the pages: narrowing the list. */
  search: ReactNode
  /** The chats, scrolled on their own. */
  children: ReactNode
}

/** Under the sidebar's head: what it lists with the switch, a new chat, the project's pages, a search, and the
 *  person's recent chats. */
export function ChatsSidebarBody({ tabs, onNew, pages, search, children }: Props) {
  return (
    <>
      <Box px="md" pt="xs" pb="sm" flexShrink={0}>
        {tabs}
      </Box>
      <Box px="sm" flexShrink={0}>
        <NavItem
          as="button"
          tone="canvas"
          w="full"
          justifyContent="flex-start"
          textAlign="left"
          icon={<Plus size={16} />}
          label="New chat"
          onClick={onNew}
        />
        <Box mt="2px">{pages}</Box>
      </Box>
      <Box px="sm" pt="md" pb="xs" flexShrink={0}>
        {search}
      </Box>
      <Text fontSize="12.5px" color="ink.muted" px="md" pt="md" pb="xs" flexShrink={0}>
        Recents
      </Text>
      <Box flex={1} minH={0} overflowY="auto" px="sm" pb="sm">
        {children}
      </Box>
    </>
  )
}
