import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { NavItem, Text } from '@blacksmith/ui-kit'

interface Props {
  onNew: () => void
  /** The project's pages, under New chat. */
  pages: ReactNode
  /** The chats, scrolled on their own. */
  children: ReactNode
}

/** Under the sidebar's head: a new chat, the project's pages, and the person's recent chats. */
export function ChatsSidebarBody({ onNew, pages, children }: Props) {
  return (
    <>
      <Box px="sm" pt="xs" flexShrink={0}>
        <NavItem as="button" tone="canvas" w="full" icon={<Plus size={16} />} label="New chat" onClick={onNew} />
        <Box mt="2px">{pages}</Box>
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
