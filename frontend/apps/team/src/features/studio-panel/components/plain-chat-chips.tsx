import { Wrap } from '@chakra-ui/react'
import { DocChip } from '@/features/studio/composer/components/doc-chip'
import { LogChip } from '@/features/studio/composer/components/log-chip'
import { ThreatChip } from '@/features/studio/composer/components/threat-chip'
import { TicketChip } from '@/features/studio/composer/components/ticket-chip'
import { useOpenThreat } from '@/features/studio/composer/hooks/use-open-threat'
import type { PlainChatAttached } from '../hooks/use-plain-chat-attached'

/** What waits above the plain chat's box for the next message: the tickets picked beside it, the threats and docs
 *  dropped on it, and the log lines picked beside it. */
export function PlainChatChips({ attached }: { attached: PlainChatAttached }) {
  const openThreat = useOpenThreat()
  return (
    <Wrap spacing="xs">
      {attached.tickets.map((ticket) => (
        <TicketChip key={ticket.key} ticket={ticket} onRemove={() => attached.removeTicket(ticket.key)} />
      ))}
      {attached.threats.map((threat) => (
        <ThreatChip
          key={threat.key}
          threat={threat}
          onRemove={() => attached.removeThreat(threat.key)}
          onOpen={() => openThreat(threat.key)}
        />
      ))}
      {attached.docs.map((doc) => (
        <DocChip key={doc.key} doc={doc} onRemove={() => attached.removeDoc(doc.key)} />
      ))}
      {attached.logs.map((snippet) => (
        <LogChip key={snippet.key} snippet={snippet} onRemove={() => attached.removeLog(snippet.key)} />
      ))}
    </Wrap>
  )
}
