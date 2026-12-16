import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import type { ChatTarget } from '@/api/hooks/chat'
import { useTaskToChat } from '@/api/hooks/project-sessions'
import { useLiveSessionTickets } from '@/api/ws-v2'
import { AGENT_SESSION_KIND } from '@/features/agent-worker/utils/agent-session-kind'
import { useStudioGo } from '@/stores'
import { asksWhereToWork } from '../utils/asks-where-to-work'
import type { TicketRef } from '../utils/ticket-ref'

/** A ticket handed to a chat that already works another, held while the agent asks where to work it. */
export interface TicketAsk {
  ticket: TicketRef
  note: string
  /** The tickets the chat works now, by code, for the question. */
  working: string[]
}

/** Where a ticket handed to a codebase chat is worked: here, without asking, when the chat has none yet or already
 *  works it; otherwise the agent asks, and a new chat takes it with what was written, the page turning to it. */
export function useTicketChoice(
  target: ChatTarget,
  handHere: (ticket: TicketRef, note: string) => void,
  /** Once the ticket is in its new chat: the composer lets it go. */
  onHandedOn: () => void,
) {
  const go = useStudioGo()
  const toast = useToast()
  const projectId = target.kind === 'session' ? target.projectId : ''
  const { data: worked } = useLiveSessionTickets(projectId, target.kind === 'session' ? target.sessionId : '')
  const toChat = useTaskToChat(projectId, AGENT_SESSION_KIND)
  const [ask, setAsk] = useState<TicketAsk | null>(null)
  return {
    ask,
    isStarting: toChat.isPending,
    /** Hands the ticket here, or holds it and asks. */
    send: (ticket: TicketRef, note: string) => {
      if (asksWhereToWork(ticket, worked ?? []))
        setAsk({ ticket, note, working: (worked ?? []).map((each) => each.code) })
      else handHere(ticket, note)
    },
    here: () => {
      if (!ask) return
      handHere(ask.ticket, ask.note)
      setAsk(null)
    },
    newChat: () => {
      if (!ask) return
      toChat.hand(ask.ticket.id, ask.note, [], {
        onSuccess: (session) => {
          setAsk(null)
          onHandedOn()
          go(session.id)
        },
        onError: (error) =>
          toast({ intent: 'danger', title: 'Could not start a new chat for the ticket', description: error.message }),
      })
    },
    dismiss: () => setAsk(null),
  }
}

export type TicketChoice = ReturnType<typeof useTicketChoice>
