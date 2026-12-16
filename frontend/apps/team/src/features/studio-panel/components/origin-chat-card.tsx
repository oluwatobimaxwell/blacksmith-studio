import type { SessionOrigin } from '@blacksmith/api'
import { MessagesSquare } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { RecordFrame, RecordRow, Text } from '@blacksmith/ui-kit'

interface Props {
  origin: SessionOrigin
  /** Opens it on a tab beside the chat. */
  onOpen: () => void
}

/** At the head of a studio chat started from a plain chat: where it came from, which the agent here has read, opened
 *  on a tab beside the chat. */
export function OriginChatCard({ origin, onOpen }: Props) {
  const title = origin.title || 'New chat'
  return (
    <RecordFrame>
      <RecordRow
        isCompact
        start={
          <Box color="ink.muted" display="flex" aria-hidden>
            <MessagesSquare size={14} />
          </Box>
        }
        title={title}
        end={
          <Text fontSize="12px" color="ink.faint">
            Your chat
          </Text>
        }
        onClick={onOpen}
        aria-label={`Open the chat this started from: ${title}`}
      />
    </RecordFrame>
  )
}
