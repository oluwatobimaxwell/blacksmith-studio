import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { LaneScroller } from '@blacksmith/common/board'
import { type DocRef } from '@blacksmith/common/docs-screen'
import type { TicketRef } from '@/features/studio/composer/utils/ticket-ref'
import { useChatRecent } from '../hooks/use-chat-recent'
import { RecentDocCard } from './recent-doc-card'
import { RecentTicketCard } from './recent-ticket-card'

interface Props {
  /** Adds a ticket to the message; none where the chat cannot take one. */
  onPickTicket?: (ticket: TicketRef) => void
  onPickDoc: (doc: DocRef) => void
}

const CARD_WIDTH = '208px'

/** Under an unstarted chat's box, as Claude offers its recent artifacts: a row of cards, the tickets waiting on the
 *  reader first, then the artifacts changed last, stepped through sideways; each is added to the message when picked.
 *  Nothing until the project has loaded, so the row never shifts under the reader. */
export function ChatRecent({ onPickTicket, onPickDoc }: Props) {
  const { tickets, docs, isLoading } = useChatRecent()
  const shownTickets = onPickTicket ? tickets : []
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
            <RecentTicketCard need={need} onPick={onPickTicket!} />
          </Box>
        ))}
        {docs.map((doc) => (
          <Box key={doc.id} flex={`0 0 ${CARD_WIDTH}`}>
            <RecentDocCard doc={doc} onPick={onPickDoc} />
          </Box>
        ))}
      </LaneScroller>
    </Box>
  )
}
