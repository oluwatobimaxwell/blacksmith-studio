import { Box } from '@chakra-ui/react'
import { ChatsSidebarSwitch } from './chats-sidebar-switch'

interface Props {
  isOpen: boolean
  onToggle: () => void
  /** The gap beside it in its row, folded away with it; the bar's by default. */
  foldGap?: string
}

/** The sidebar's switch at the start of the studio's bar, or of the tabs' strip while they are the full width, while
 *  the sidebar is shut. It folds away as the sidebar opens, whose own head then holds the switch in the same place,
 *  rather than popping out. */
export function ChatsBarSwitch({ isOpen, onToggle, foldGap }: Props) {
  return (
    <Box
      display="flex"
      flexShrink={0}
      w={isOpen ? 0 : '32px'}
      mr={isOpen ? (foldGap ? `-${foldGap}` : { base: '-xs', md: '-md' }) : 0}
      opacity={isOpen ? 0 : 1}
      overflow="hidden"
      transition="width 0.24s ease, margin 0.24s ease, opacity 0.16s ease"
      inert={isOpen}
      aria-hidden={isOpen}
    >
      <ChatsSidebarSwitch isOpen={false} onToggle={onToggle} />
    </Box>
  )
}
