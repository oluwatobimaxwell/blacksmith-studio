import { FileDiff, GitBranch } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import type { SessionTicket } from '@blacksmith/api'
import { DetailRow } from '../../screen/components/details/detail-row'
import type { PrStatusState } from '../hooks/use-pr-status'
import { TicketPrRow } from './ticket-pr-row'

interface Props {
  branch: { name: string; url: string | null }
  tickets: readonly SessionTicket[]
  pr: PrStatusState
  /** Opens Changes on this branch. */
  onViewChanges: () => void
}

/** Another branch the chat works on: its name opening on GitHub, and under it each ticket's pull request from it and
 *  its changes, a click from Changes beside the chat. */
export function TicketBranch({ branch, tickets, pr, onViewChanges }: Props) {
  return (
    <Box>
      <DetailRow icon={<GitBranch size={15} />} isMono href={branch.url ?? undefined}>
        {branch.name}
      </DetailRow>
      <Box pl="lg">
        {tickets.map((ticket) => (
          <TicketPrRow key={ticket.id} ticket={ticket} pr={pr} />
        ))}
        <DetailRow icon={<FileDiff size={15} />} to={onViewChanges}>
          View changes
        </DetailRow>
      </Box>
    </Box>
  )
}
