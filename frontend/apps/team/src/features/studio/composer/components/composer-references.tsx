import type { CodeNote, DesignNote } from '@blacksmith/api'
import type { DocRef } from '@blacksmith/common/docs-screen'
import type { LogSnippet } from '@blacksmith/common/log-snippet'
import type { CodeReference } from '../utils/code-references'
import { pathToOpen, referenceKey } from '../utils/code-references'
import { useOpenThreat } from '../hooks/use-open-threat'
import { useOpenCode } from '../../code/components/code-comments/open-code-context'
import { ReferenceChip } from '../../code/components/code-comments/reference-chip'
import type { AppCardRef } from '../../apps/utils/app-card'
import { AppCardChip } from './app-card-chip'
import { CodeNoteChip } from './code-note-chip'
import { DesignNoteChip } from './design-note-chip'
import { DocChip } from './doc-chip'
import { LogChip } from './log-chip'
import { ThreatChip } from './threat-chip'
import { TicketChip } from './ticket-chip'
import type { TicketRef } from '../utils/ticket-ref'
import type { ThreatRef } from '@/features/security/utils'

interface Props {
  references: readonly CodeReference[]
  onRemove: (key: string) => void
  designNotes: readonly DesignNote[]
  onRemoveDesignNote: (id: string) => void
  codeNotes: readonly CodeNote[]
  onRemoveCodeNote: (id: string) => void
  threats: readonly ThreatRef[]
  onRemoveThreat: (key: string) => void
  docs: readonly DocRef[]
  onRemoveDoc: (key: string) => void
  logs: readonly LogSnippet[]
  onRemoveLog: (key: string) => void
  /** Apps' cards picked for it. */
  appCards: readonly AppCardRef[]
  onRemoveAppCard: (key: string) => void
  /** The ticket the message hands to the chat to work, when one is picked. */
  ticket?: TicketRef | null
  onRemoveTicket?: () => void
}

/** What the next message brings, as chips above the box: the ticket it hands on, the code it points at, each one to
 *  open in the code or take off, and the design notes, review comments, threats, docs, log lines and apps' cards it passes on, each threat to
 *  open in the Security center and each doc to open. */
export function ComposerReferences({
  references,
  onRemove,
  designNotes,
  onRemoveDesignNote,
  codeNotes,
  onRemoveCodeNote,
  threats,
  onRemoveThreat,
  docs,
  onRemoveDoc,
  logs,
  onRemoveLog,
  appCards,
  onRemoveAppCard,
  ticket = null,
  onRemoveTicket,
}: Props) {
  const openCode = useOpenCode()
  const openThreat = useOpenThreat()
  return (
    <>
      {ticket && onRemoveTicket && <TicketChip ticket={ticket} onRemove={onRemoveTicket} />}
      {references.map((reference) => {
        const key = referenceKey(reference)
        return (
          <ReferenceChip
            key={key}
            reference={reference}
            onRemove={() => onRemove(key)}
            onOpen={openCode ? () => openCode(pathToOpen(reference)) : undefined}
          />
        )
      })}
      {designNotes.map((note) => (
        <DesignNoteChip key={note.id} note={note} onRemove={() => onRemoveDesignNote(note.id)} />
      ))}
      {codeNotes.map((note) => (
        <CodeNoteChip key={note.id} note={note} onRemove={() => onRemoveCodeNote(note.id)} />
      ))}
      {threats.map((threat) => (
        <ThreatChip
          key={threat.key}
          threat={threat}
          onRemove={() => onRemoveThreat(threat.key)}
          onOpen={() => openThreat(threat.key)}
        />
      ))}
      {docs.map((doc) => (
        <DocChip key={doc.key} doc={doc} onRemove={() => onRemoveDoc(doc.key)} />
      ))}
      {logs.map((snippet) => (
        <LogChip key={snippet.key} snippet={snippet} onRemove={() => onRemoveLog(snippet.key)} />
      ))}
      {appCards.map((card) => (
        <AppCardChip key={card.key} card={card} onRemove={() => onRemoveAppCard(card.key)} />
      ))}
    </>
  )
}
