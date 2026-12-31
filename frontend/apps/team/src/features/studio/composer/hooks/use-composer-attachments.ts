import { carriesCodePath, readCodePathDrag } from '@blacksmith/common/codebase-explorer'
import { carriesDoc, docsMessage, readDocDrag } from '@blacksmith/common/docs-screen'
import { logsMessage } from '@blacksmith/common/log-snippet'
import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import type { ThreatRef } from '@/features/security/utils'
import { useStableCallback } from '@/shared/hooks'
import { attachmentActions } from '@/stores'
import { appCardsMessage } from '../../apps/utils/app-card'
import { carriesCodeNote, readCodeNoteDrag } from '../utils/code-note-drag'
import { codeNotesMessage } from '../utils/code-notes-message'
import { formatMessage } from '../utils/code-references'
import { COMPOSER_LIST_KINDS, composerListId } from '../utils/composer-list-id'
import { carriesDesignNote, readDesignNoteDrag } from '../utils/design-note-drag'
import { carriesThreats, readThreatDrag } from '../utils/threat-drag'
import { threatsMessage } from '../utils/threats-message'
import { useCodeReferences } from './use-code-references'
import { useComposerAppCards } from './use-composer-app-cards'
import { useComposerCodeNotes } from './use-composer-code-notes'
import { useComposerDesignNotes } from './use-composer-design-notes'
import { useComposerDocs } from './use-composer-docs'
import { useComposerLogs } from './use-composer-logs'
import { useComposerThreats } from './use-composer-threats'

/** What waits above a code chat's box to go with its next message: files and lines from the code, design notes and
 *  review comments, threats, docs, log lines and apps' cards, each dropped on the box or passed on to it. Sent, they
 *  are let go together, in one change. */
export function useComposerAttachments(target: ChatTarget) {
  const ownerId = chatOwnerId(target)
  const { references, addReference, removeReference } = useCodeReferences(ownerId)
  const { designNotes, addDesignNotes, removeDesignNote } = useComposerDesignNotes(target)
  const { codeNotes, addCodeNotes, removeCodeNote } = useComposerCodeNotes(target)
  const { threats, addThreats, removeThreat } = useComposerThreats(target)
  const { docs, addDoc, removeDoc } = useComposerDocs(target)
  const { logs, addLog, removeLog } = useComposerLogs(target)
  const { appCards, addAppCard, removeAppCard } = useComposerAppCards(target)
  // Fixed identities: they reach every line of code that can be commented on.
  const attachReference = useStableCallback(addReference)
  const attachDesignNotes = useStableCallback(addDesignNotes)
  const attachCodeNotes = useStableCallback(addCodeNotes)
  const attachLog = useStableCallback(addLog)

  return {
    references,
    addReference: attachReference,
    removeReference,
    designNotes,
    addDesignNotes: attachDesignNotes,
    removeDesignNote,
    codeNotes,
    addCodeNotes: attachCodeNotes,
    removeCodeNote,
    threats,
    addThreats,
    /** A threat from the Security tab, passed on with the next message. */
    addThreat: (threat: ThreatRef) => addThreats([threat]),
    removeThreat,
    docs,
    addDoc,
    removeDoc,
    appCards,
    addAppCard,
    removeAppCard,
    logs,
    addLog: attachLog,
    removeLog,
    /** Something waits above the box. */
    hasAny:
      references.length > 0 ||
      designNotes.length > 0 ||
      codeNotes.length > 0 ||
      threats.length > 0 ||
      docs.length > 0 ||
      logs.length > 0 ||
      appCards.length > 0,
    /** The words written with everything waiting named in them, but the design notes, which go around the whole. */
    toMessage: (text: string) =>
      appCardsMessage(
        appCards,
        logsMessage(
          logs,
          docsMessage(docs, threatsMessage(threats, codeNotesMessage(codeNotes, formatMessage(references, text)))),
        ),
      ),
    /** Everything waiting let go at once, as the message carrying it is sent. */
    clear: () => attachmentActions.clear(COMPOSER_LIST_KINDS.map((kind) => composerListId(ownerId, kind))),
    /** What dragged over the box could wait above it. */
    accepts: (types: readonly string[]) =>
      carriesCodePath(types) ||
      carriesDesignNote(types) ||
      carriesCodeNote(types) ||
      carriesThreats(types) ||
      carriesDoc(types),
    /** A file or folder dragged in from a code tree, pointed at by the next message; or a design note, a review
     *  comment, threats or a doc, passed on with it. */
    drop: (dataTransfer: DataTransfer) => {
      const doc = readDocDrag(dataTransfer)
      if (doc) return addDoc(doc)
      const dropped = readThreatDrag(dataTransfer)
      if (dropped.length) return addThreats(dropped)
      const noteId = readDesignNoteDrag(dataTransfer)
      if (noteId) return addDesignNotes([noteId])
      const codeNoteId = readCodeNoteDrag(dataTransfer)
      if (codeNoteId) return addCodeNotes([codeNoteId])
      const dragged = readCodePathDrag(dataTransfer)
      if (dragged) addReference({ kind: 'path', ...dragged })
    },
  }
}
