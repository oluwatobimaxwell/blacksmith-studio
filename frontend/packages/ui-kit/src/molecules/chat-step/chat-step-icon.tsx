import { Box } from '@chakra-ui/react'
import { OrbitLoader } from '../../atoms/orbit-loader'
import { ChatIcon, type ChatIconType } from '../chat-card/chat-icon'

interface Props {
  icon?: ChatIconType
  /** Still under way: a loader in the icon's place. */
  isLive?: boolean
}

/** The slot at the start of a chat line: its icon, or a loader while it works. One width for every line, so their
 *  words start in one column. */
export function ChatStepIcon({ icon, isLive = false }: Props) {
  return (
    <Box display="inline-flex" w="16px" justifyContent="center" flexShrink={0} color="ink.faint">
      {isLive ? <OrbitLoader size="md" /> : icon ? <ChatIcon icon={icon} size={14} /> : null}
    </Box>
  )
}
