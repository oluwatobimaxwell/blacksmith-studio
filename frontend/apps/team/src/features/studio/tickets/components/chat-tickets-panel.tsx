import { ListChecks } from 'lucide-react'
import type { SessionTicket } from '@blacksmith/api'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { ShellPage, ShellPageHead } from '@blacksmith/common/shell-page'
import { Button, RecordList } from '@blacksmith/ui-kit'
import { ChatTicketRow } from './chat-ticket-row'

interface Props {
  tickets: readonly SessionTicket[]
  onOpen: (taskId: string) => void
  /** The project's work, to find a ticket to work here. */
  onBrowse: () => void
}

/** The tickets this chat works, as a page of the tab: in the order they were handed to it, each opened whole with a
 *  click and dragged onto the composer; or that it works none yet, with the way to the project's work. */
export function ChatTicketsPanel({ tickets, onOpen, onBrowse }: Props) {
  const isEmpty = !tickets.length
  return (
    <ShellPage
      isEmpty={isEmpty}
      header={
        !isEmpty && (
          <ShellPageHead
            title="This chat"
            description="The tickets this chat works on. Drag one onto the message box to work on it again."
          />
        )
      }
    >
      {isEmpty ? (
        <PageEmpty
          icon={<ListChecks />}
          title="No tickets in this chat yet"
          description="Add one from a sprint or the backlog, or drop one on the message box, and the agent works on it here."
          action={
            <Button size="sm" variant="secondary" onClick={onBrowse}>
              Browse the sprints
            </Button>
          }
        />
      ) : (
        <RecordList
          items={[...tickets]}
          getItemKey={(ticket) => ticket.id}
          renderItem={(ticket) => <ChatTicketRow ticket={ticket} onOpen={() => onOpen(ticket.task_id)} />}
          isOnPage
        />
      )}
    </ShellPage>
  )
}
