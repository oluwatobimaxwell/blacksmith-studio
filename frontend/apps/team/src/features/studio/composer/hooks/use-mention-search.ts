import { useMemo, useState } from 'react'
import { docRef, type DocRef } from '@blacksmith/common/docs-screen'
import { usePickerKeys } from '@blacksmith/common/picker-menu'
import { useDebounce } from '@blacksmith/common/hooks'
import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import { useProjectDocs } from '@/api/hooks/project-docs'
import { useOpenTickets } from '@/api/hooks/tasks'
import { useArtifactHref } from '../../artifacts/hooks/use-artifact-href'
import type { PathReference } from '../utils/code-references'
import { ticketRefOf, type TicketRef } from '../utils/ticket-ref'
import { mentionGroups, type MentionItem } from '../utils/mention-items'
import { searchArtifacts } from '../utils/search-artifacts'
import { useCodebaseMatches } from './use-codebase-matches'

/** How what an `@` picks goes with the message: a code reference, a ticket to work, an artifact. */
export interface MentionAdds {
  reference: (reference: PathReference) => void
  ticket: (ticket: TicketRef) => void
  doc: (doc: DocRef) => void
}

/** The search an `@` opens, over everything a message can point at: the codebase a folder at a time, the project's
 *  open tickets where one can be picked, and its artifacts. The arrows move through all of them, Enter adds the one
 *  marked, Tab goes into a folder, Escape closes. */
export function useMentionSearch(
  projectId: string,
  source: CodebaseSource,
  canPickTicket: boolean,
  adds: MentionAdds,
  onClose: () => void,
) {
  const hrefOf = useArtifactHref()
  const onPick = (item: MentionItem) => {
    if (item.kind === 'code') adds.reference(item.reference)
    else if (item.kind === 'ticket') adds.ticket(ticketRefOf(item.task))
    else adds.doc(docRef(item.doc, hrefOf(item.doc)))
    onClose()
  }
  const [query, setQuery] = useState('')
  const code = useCodebaseMatches(source, query)
  const ticketSearch = useDebounce(query, 250)
  const tickets = useOpenTickets({ projectId, search: ticketSearch, enabled: canPickTicket })
  const docs = useProjectDocs(projectId)
  const groups = useMemo(
    () =>
      mentionGroups(
        code.items,
        canPickTicket ? (tickets.data?.results ?? []) : [],
        searchArtifacts(docs.data?.results ?? [], query),
      ),
    [code.items, canPickTicket, tickets.data, docs.data, query],
  )
  const items = useMemo(() => groups.flatMap((group) => group.items), [groups])
  const enter = (item: MentionItem | undefined) => {
    if (item?.kind === 'code' && code.goesInto(item.reference)) setQuery(`${item.reference.path}/`)
    else if (item) onPick(item)
  }
  const { active, setActive, listRef } = usePickerKeys({
    count: items.length,
    resetOn: query,
    onPick: (index) => {
      const item = items[index]
      if (item) onPick(item)
    },
    onComplete: (index) => enter(items[index]),
    onDismiss: onClose,
  })

  return {
    query,
    setQuery,
    groups,
    folder: code.folder,
    isLoading: items.length === 0 && (code.isLoading || docs.isLoading || (canPickTicket && tickets.isLoading)),
    isEmpty: items.length === 0,
    listRef,
    isActive: (item: MentionItem) => items[active] === item,
    mark: (item: MentionItem) => setActive(items.indexOf(item)),
    /** Goes into a folder, or adds what is picked. */
    enter,
  }
}
