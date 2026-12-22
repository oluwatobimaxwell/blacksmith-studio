import { carriesDoc, docsMessage, readDocDrag, type DocRef } from '@blacksmith/common/docs-screen'
import { useCallback, useRef, useState } from 'react'
import { logMessageNow, logsMessage, type LogSnippet } from '@blacksmith/common/log-snippet'
import { useKeptList } from '@/shared/hooks'
import { carriesThreats, readThreatDrag } from '@/features/studio/composer/utils/threat-drag'
import { threatsMessage } from '@/features/studio/composer/utils/threats-message'
import { plainChatAttachedKey } from '../utils/panel-keys'
import { usePanelDrop } from './use-panel-drop'
import type { ThreatRef } from '@/features/security/utils'
import type { TicketRef } from '@/features/studio/composer/utils/ticket-ref'
import { ticketsMessage } from '../utils/tickets-message'

/** Threats from the Security center and docs dropped on the plain chat, tickets and log lines picked beside it (or sent from there), waiting above its box to go with the next
 *  message, which names them for the agent to read. */
export function usePlainChatAttached(projectId: string) {
  const threats = useKeptList<ThreatRef>(plainChatAttachedKey(projectId, 'threats'))
  const docs = useKeptList<DocRef>(plainChatAttachedKey(projectId, 'docs'))
  const logs = useKeptList<LogSnippet>(plainChatAttachedKey(projectId, 'logs'))
  const tickets = useKeptList<TicketRef>(plainChatAttachedKey(projectId, 'tickets'))
  const [outgoing, setOutgoing] = useState<readonly string[]>([])
  const waiting = useRef<readonly string[]>([])
  const queue = (message: string) => {
    waiting.current = [...waiting.current, message]
    setOutgoing(waiting.current)
  }
  const drop = usePanelDrop(
    (types) => carriesThreats(types) || carriesDoc(types),
    (dataTransfer) => {
      const dropped = readThreatDrag(dataTransfer)
      const doc = readDocDrag(dataTransfer)
      threats.add(dropped)
      if (doc) docs.add([doc])
      return dropped.length > 0 || doc !== null
    },
  )
  return {
    threats: threats.items,
    docs: docs.items,
    logs: logs.items,
    tickets: tickets.items,
    addLog: (snippet: LogSnippet) => logs.add([snippet]),
    /** A threat picked beside the chat, waiting above its box. */
    addThreat: (threat: ThreatRef) => threats.add([threat]),
    /** A ticket picked beside the chat, waiting above its box. */
    addTicket: (ticket: TicketRef) => tickets.add([ticket]),
    /** An artifact picked beside the chat, waiting above its box. */
    addDoc: (doc: DocRef) => docs.add([doc]),
    /** Messages to send, each on its own, as soon as the chat can: log lines sent from beside it, and asks about an
     *  artifact. */
    outgoing,
    sendLog: (snippet: LogSnippet) => queue(logMessageNow(snippet)),
    sendMessage: queue,
    /** The messages waiting, taken out at once: a second take before the chat renders again gets none. */
    takeOutgoing: useCallback(() => {
      const taken = waiting.current
      waiting.current = []
      setOutgoing([])
      return taken
    }, []),
    drop,
    removeThreat: threats.remove,
    removeDoc: docs.remove,
    removeLog: logs.remove,
    removeTicket: tickets.remove,
    hasAny: threats.items.length > 0 || docs.items.length > 0 || logs.items.length > 0 || tickets.items.length > 0,
    toMessage: (text: string) =>
      ticketsMessage(
        tickets.items,
        logsMessage(logs.items, docsMessage(docs.items, threatsMessage(threats.items, text))),
      ),
    clear: () => {
      threats.clear()
      docs.clear()
      logs.clear()
      tickets.clear()
    },
  }
}

export type PlainChatAttached = ReturnType<typeof usePlainChatAttached>
