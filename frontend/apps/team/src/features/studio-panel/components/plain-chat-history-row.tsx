import { Trash2 } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import type { Conversation } from '@blacksmith/api'
import { Flex, IconButton, LiveDot, RecordRow, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common/utils'

interface Props {
  chat: Conversation
  /** The chat the panel shows now. */
  isCurrent: boolean
  onOpen: () => void
  onDelete: () => void
}

/** One plain chat in the history: what it is about and when it was last active. The one open now carries a dot;
 *  on hover, deleting takes the place of the time. */
export function PlainChatHistoryRow({ chat, isCurrent, onOpen, onDelete }: Props) {
  return (
    <Box role="group" aria-current={isCurrent || undefined}>
      <RecordRow
        title={chat.title || 'New chat'}
        start={
          <Flex w="6px" justify="center">
            {isCurrent && <LiveDot intent="success" size="sm" pulse={false} />}
          </Flex>
        }
        onClick={onOpen}
        hasNestedControls
        hideChevron
        isCompact
        end={
          <Box display="grid" justifyItems="end" alignItems="center">
            <Text
              gridArea="1 / 1"
              fontSize="11.5px"
              color="ink.faint"
              transition="opacity 120ms ease"
              _groupHover={{ opacity: 0 }}
              _groupFocusWithin={{ opacity: 0 }}
            >
              {formatRelativeTime(chat.last_message_at ?? chat.created_at)}
            </Text>
            <Box
              gridArea="1 / 1"
              opacity={0}
              transition="opacity 120ms ease"
              _groupHover={{ opacity: 1 }}
              _groupFocusWithin={{ opacity: 1 }}
            >
              <IconButton
                aria-label="Delete this chat"
                icon={<Trash2 size={13} />}
                variant="subtle"
                size="xs"
                onClick={(event) => {
                  // Kept off the row, which opens the chat and closes the history.
                  event.stopPropagation()
                  onDelete()
                }}
              />
            </Box>
          </Box>
        }
      />
    </Box>
  )
}
