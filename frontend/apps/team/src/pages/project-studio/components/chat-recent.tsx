import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { LaneScroller } from '@blacksmith/common/board'
import { useChatRecent } from '../hooks/use-chat-recent'
import { RecentDocCard } from './recent-doc-card'
import { RecentTicketCard } from './recent-ticket-card'

interface Props {
  /** Whether the chat takes tickets, so they are offered. */
  showsTickets?: boolean
}

const CARD_WIDTH = '224px'

/** Under an unstarted chat's box, as Claude offers its recent artifacts: a row of cards, the tickets waiting on the
 *  reader first, then the artifacts changed last, stepped through sideways; each opens its page, or is
 *  dropped on the chat to be added to the message.
 *  Nothing until the project has loaded, so the row never shifts under the reader. */
export function ChatRecent({ showsTickets = true }: Props) {
  const { tickets, docs, isLoading } = useChatRecent()
  const shownTickets = showsTickets ? tickets : []
  if (isLoading || (shownTickets.length === 0 && docs.length === 0)) return null
  return (
    <Box mt="lg">
      <LaneScroller
        label="Recent"
        heading={
          <Text fontSize="13px" color="ink.muted" px="xs">
            Recent
          </Text>
        }
      >
        {shownTickets.map((need) => (
          <Box key={need.key} flex={`0 0 ${CARD_WIDTH}`}>
            <RecentTicketCard need={need} />
          </Box>
        ))}
        {docs.map((doc) => (
          <Box key={doc.id} flex={`0 0 ${CARD_WIDTH}`}>
            <RecentDocCard doc={doc} />
          </Box>
        ))}
      </LaneScroller>
    </Box>
  )
}
