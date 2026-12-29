import { useMemo, useState } from 'react'
import type { TaskMessage } from '@blacksmith/api'
import type { ChatView } from '@blacksmith/common/chat-view'
import { carriesCodePath, readCodePathDrag } from '@blacksmith/common/codebase-explorer'
import { carriesDoc, docsMessage, readDocDrag } from '@blacksmith/common/docs-screen'
import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { useStableCallback } from '@/shared/hooks'
import { carriesCodeNote, readCodeNoteDrag } from '../utils/code-note-drag'
import { carriesDesignNote, readDesignNoteDrag } from '../utils/design-note-drag'
import { carriesThreats, readThreatDrag } from '../utils/threat-drag'
import { codeNotesMessage } from '../utils/code-notes-message'
import { designNotesMessage } from '../utils/design-notes-message'
import { formatMessage, type CodeReference } from '../utils/code-references'
import { threatsMessage } from '../utils/threats-message'
import type { ThreatRef } from '@/features/security/utils'
import { useCodeReferences } from './use-code-references'
import { useComposerCodeNotes } from './use-composer-code-notes'
import { useComposerDesignNotes } from './use-composer-design-notes'
import { useComposerDocs } from './use-composer-docs'
import { appCardsMessage } from '../../apps/utils/app-card'
import { useComposerAppCards } from './use-composer-app-cards'
import { useComposerLogs } from './use-composer-logs'
import { logMessageNow, logsMessage, type LogHandoff, type LogSnippet } from '@blacksmith/common/log-snippet'
import { useComposerThreats } from './use-composer-threats'
import { useComposerTicket } from './use-composer-ticket'
import { useReviewIssues } from './use-review-issues'
import { useSlashActions } from './use-slash-actions'
import { useFileMention } from './use-file-mention'
import { usePlusMenu } from './use-plus-menu'
import { draftActions, useDraftKey } from '@/stores'
import { carriesTask, readTaskRefDrag } from '@/features/studio-panel'
import { ticketRefOf } from '../utils/ticket-ref'
import { usePendingMessages } from '../../conversation/hooks/use-pending-messages'

interface Args {
  target: ChatTarget
  teammateName: string
  /** Whether the reader may chat here. */
  canChat: boolean
  /** Whether a teammate is on the ticket to chat with; a project session always has one. */
  hasTeammate: boolean
  /** The chat's messages as the server has them, which pending ones give way to. */
  messages: readonly TaskMessage[]
  /** The page the person is on, sent with each message for the teammate; a project session's chat only. */
  view?: ChatView
}

/** Writing to the teammate. A message shows at once and reaches the session in the background.
 *  Typing `/` opens the quick actions, searching from there, and `\` the codebase's files. Files and lines from the code
 *  wait above the box as chips and go with the next message written in it, and so do design notes and review comments
 *  passed on or dropped on it, threats dropped from the Security center, and log lines picked in the
 *  Infrastructures tab; design notes' pictures go with them. In a
 *  codebase chat, a ticket picked waits there too, and the message hands it to the chat to work. */
export function useStudioComposer({ target, teammateName, canChat, hasTeammate, messages, view }: Args) {
  const ownerId = chatOwnerId(target)
  const draftId = useDraftKey(ownerId)
  const outbox = usePendingMessages(target, messages, view)
  const setDraft = (text: string) => draftActions.set(draftId, text)
  const [focusSignal, setFocusSignal] = useState(0)
  const { references, addReference, removeReference, clearReferences } = useCodeReferences(ownerId)
  const { designNotes, addDesignNotes, removeDesignNote, clearDesignNotes } = useComposerDesignNotes(target)
  const { codeNotes, addCodeNotes, removeCodeNote, clearCodeNotes } = useComposerCodeNotes(target)
  const { threats, addThreats, removeThreat, clearThreats } = useComposerThreats(target)
  const { docs, addDoc, removeDoc, clearDocs } = useComposerDocs(target)
  const { logs, addLog, removeLog, clearLogs } = useComposerLogs(target)
  const { appCards, addAppCard, removeAppCard, clearAppCards } = useComposerAppCards(target)
  const ticket = useComposerTicket(target, outbox.sendTicket)
  const reviewIssues = useReviewIssues({ target, added: [...codeNotes, ...designNotes], addCodeNotes, addDesignNotes })
  const isDisabled = !canChat || !hasTeammate
  // Fixed identities: they reach every line of code that can be commented on.
  const attachReference = useStableCallback(addReference)
  const attachDesignNotes = useStableCallback(addDesignNotes)
  const attachCodeNotes = useStableCallback(addCodeNotes)
  const refocus = useStableCallback(() => setFocusSignal((was) => was + 1))
  // Stable, so the quick actions built from it are not rebuilt on every render.
  const fillCommand = useStableCallback((command: string) => {
    setDraft(`${command} `)
    refocus()
  })
  const plusMenu = usePlusMenu()
  const mention = useFileMention(draftId, attachReference, refocus, plusMenu)
  const sendReference = useStableCallback((reference: CodeReference) => outbox.send(formatMessage([reference], '')))
  const sendCommand = useStableCallback((command: string) => outbox.send(command))
  const sendMessage = useStableCallback((text: string, files: File[] = []) => outbox.send(text, files))
  const slash = useSlashActions(setDraft, sendCommand)
  const attachLog = useStableCallback(addLog)
  const sendLog = useStableCallback((snippet: LogSnippet) => outbox.send(logMessageNow(snippet)))
  // Kept the same across renders: it reaches every entry in the chat, each memoized.
  const failed = useMemo(() => ({ retry: outbox.retry, discard: outbox.discard }), [outbox.retry, outbox.discard])
  const logHandoff = useMemo<LogHandoff | null>(
    () => (isDisabled ? null : { to: teammateName, attach: attachLog, send: sendLog }),
    [isDisabled, teammateName, attachLog, sendLog],
  )

  return {
    /** Whose draft the box shows: it reads it from the drafts store itself, so a keystroke redraws the box alone. */
    draftId,
    /** What is typed, a `\` starting a word opening the file picker. */
    setDraft: mention.onDraftChange,
    /** The `+` menu, with what can go with the message and how the agent works. */
    plusMenu,
    /** The file picker a `\` opens in the `+` menu, adding a file or folder to the message. */
    fileMention: mention,
    onSlashCommand: slash.onSlashCommand,
    /** The quick actions a slash in the box asks to open. */
    slashActions: slash.request,
    /** A skill's command put in the box, ready to add to and send, with the cursor after it. */
    fillCommand,
    focusSignal,
    placeholder: `Message ${teammateName}`,
    isDisabled,
    disabledReason: !hasTeammate
      ? 'Put the agent on this ticket to chat with it.'
      : canChat
        ? undefined
        : 'Only the ticket’s owner chats with the agent.',
    ...outbox,
    /** Sending again, or letting go, a message that did not go, for the chat's entries. */
    outbox: failed,
    references,
    addReference: attachReference,
    removeReference,
    designNotes,
    addDesignNotes: attachDesignNotes,
    removeDesignNote,
    codeNotes,
    addCodeNotes: attachCodeNotes,
    removeCodeNote,
    /** The review notes not yet resolved, to add to the message from the tray. */
    reviewIssues,
    threats,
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
    /** Log lines picked in the Infrastructures tab: added to the next message, or sent to the teammate now. */
    logHandoff,
    removeLog,
    ticket: ticket.ticket,
    /** A ticket can be picked to work: in a codebase chat, by someone who can write to it. */
    canPickTicket: ticket.canPick && !isDisabled,
    pickTicket: ticket.pick,
    isTicketHeld: ticket.canPick && ticket.isHeld,
    openTickets: ticket.openTab,
    removeTicket: ticket.remove,
    /** The agent's question over the box while a ticket handed to a chat working another waits. */
    ticketChoice: ticket.choice,
    /** Something waits above the box to go with the next message. */
    hasContext:
      references.length > 0 ||
      designNotes.length > 0 ||
      codeNotes.length > 0 ||
      threats.length > 0 ||
      docs.length > 0 ||
      logs.length > 0 ||
      appCards.length > 0 ||
      ticket.ticket !== null,
    /** What the box sends: its words and files, with the code, design notes, review comments, threats and log lines
     *  waiting above it. */
    sendDraft: (text: string, files: File[]) => {
      const said = appCardsMessage(
        appCards,
        logsMessage(
          logs,
          docsMessage(docs, threatsMessage(threats, codeNotesMessage(codeNotes, formatMessage(references, text)))),
        ),
      )
      if (ticket.ticket) {
        // The ticket's brief is the message; files follow it as one of their own.
        ticket.send(ticket.ticket, designNotesMessage(designNotes, said))
        if (files.length) outbox.send('', files)
      } else {
        outbox.send(
          designNotesMessage(designNotes, said),
          files,
          designNotes.map((note) => note.id),
        )
      }
      clearReferences()
      clearDesignNotes()
      clearCodeNotes()
      clearThreats()
      clearDocs()
      clearLogs()
      clearAppCards()
    },
    /** Lines commented on, sent there and then as a message of their own. */
    sendReference,
    /** A skill's command sent as it is, from outside the box. */
    sendCommand,
    /** A message sent from outside the box, as from an app's floating bar, leaving the box as it is. */
    sendMessage,
    acceptsDrop: (types: readonly string[]) =>
      !isDisabled &&
      (carriesCodePath(types) ||
        carriesDesignNote(types) ||
        carriesCodeNote(types) ||
        carriesThreats(types) ||
        carriesDoc(types) ||
        (ticket.canPick && carriesTask(types))),
    /** A file or folder dragged in from a code tree, pointed at by the next message; or a design note, a review
     *  comment, threats or a doc, passed on with it; or, in a codebase chat, a ticket, handed to it. */
    drop: (dataTransfer: DataTransfer) => {
      const droppedTicket = ticket.canPick ? readTaskRefDrag(dataTransfer) : null
      if (droppedTicket) return ticket.pick(ticketRefOf(droppedTicket))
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

export type StudioComposer = ReturnType<typeof useStudioComposer>
