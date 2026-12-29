import { useMemo, useState } from 'react'
import type { TaskMessage } from '@blacksmith/api'
import type { ChatView } from '@blacksmith/common/chat-view'
import { logMessageNow, type LogHandoff, type LogSnippet } from '@blacksmith/common/log-snippet'
import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { useStableCallback } from '@/shared/hooks'
import { draftActions, useDraftKey } from '@/stores'
import { carriesTask, readTaskRefDrag } from '@/features/studio-panel'
import { designNotesMessage } from '../utils/design-notes-message'
import { formatMessage, type CodeReference } from '../utils/code-references'
import { ticketRefOf } from '../utils/ticket-ref'
import { usePendingMessages } from '../../conversation/hooks/use-pending-messages'
import { useComposerAttachments } from './use-composer-attachments'
import { useComposerTicket } from './use-composer-ticket'
import { useReviewIssues } from './use-review-issues'
import { useSlashActions } from './use-slash-actions'
import { useFileMention } from './use-file-mention'
import { usePlusMenu } from './use-plus-menu'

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
  const attached = useComposerAttachments(target)
  const ticket = useComposerTicket(target, outbox.sendTicket)
  const reviewIssues = useReviewIssues({
    target,
    added: [...attached.codeNotes, ...attached.designNotes],
    addCodeNotes: attached.addCodeNotes,
    addDesignNotes: attached.addDesignNotes,
  })
  const isDisabled = !canChat || !hasTeammate
  const refocus = useStableCallback(() => setFocusSignal((was) => was + 1))
  // Stable, so the quick actions built from it are not rebuilt on every render.
  const fillCommand = useStableCallback((command: string) => {
    setDraft(`${command} `)
    refocus()
  })
  const plusMenu = usePlusMenu()
  const mention = useFileMention(draftId, attached.addReference, refocus, plusMenu)
  const sendReference = useStableCallback((reference: CodeReference) => outbox.send(formatMessage([reference], '')))
  const sendCommand = useStableCallback((command: string) => outbox.send(command))
  const sendMessage = useStableCallback((text: string, files: File[] = []) => outbox.send(text, files))
  const slash = useSlashActions(setDraft, sendCommand)
  const sendLog = useStableCallback((snippet: LogSnippet) => outbox.send(logMessageNow(snippet)))
  // Kept the same across renders: it reaches every entry in the chat, each memoized.
  const failed = useMemo(() => ({ retry: outbox.retry, discard: outbox.discard }), [outbox.retry, outbox.discard])
  const logHandoff = useMemo<LogHandoff | null>(
    () => (isDisabled ? null : { to: teammateName, attach: attached.addLog, send: sendLog }),
    [isDisabled, teammateName, attached.addLog, sendLog],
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
    references: attached.references,
    addReference: attached.addReference,
    removeReference: attached.removeReference,
    designNotes: attached.designNotes,
    addDesignNotes: attached.addDesignNotes,
    removeDesignNote: attached.removeDesignNote,
    codeNotes: attached.codeNotes,
    addCodeNotes: attached.addCodeNotes,
    removeCodeNote: attached.removeCodeNote,
    /** The review notes not yet resolved, to add to the message from the tray. */
    reviewIssues,
    threats: attached.threats,
    addThreat: attached.addThreat,
    removeThreat: attached.removeThreat,
    docs: attached.docs,
    addDoc: attached.addDoc,
    removeDoc: attached.removeDoc,
    appCards: attached.appCards,
    addAppCard: attached.addAppCard,
    removeAppCard: attached.removeAppCard,
    logs: attached.logs,
    /** Log lines picked in the Infrastructures tab: added to the next message, or sent to the teammate now. */
    logHandoff,
    removeLog: attached.removeLog,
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
    hasContext: attached.hasAny || ticket.ticket !== null,
    /** What the box sends: its words and files, with everything waiting above it. */
    sendDraft: (text: string, files: File[]) => {
      const said = designNotesMessage(attached.designNotes, attached.toMessage(text))
      if (ticket.ticket) {
        // The ticket's brief is the message; files follow it as one of their own.
        ticket.send(ticket.ticket, said)
        if (files.length) outbox.send('', files)
      } else {
        outbox.send(
          said,
          files,
          attached.designNotes.map((note) => note.id),
        )
      }
      attached.clear()
    },
    /** Lines commented on, sent there and then as a message of their own. */
    sendReference,
    /** A skill's command sent as it is, from outside the box. */
    sendCommand,
    /** A message sent from outside the box, as from an app's floating bar, leaving the box as it is. */
    sendMessage,
    acceptsDrop: (types: readonly string[]) =>
      !isDisabled && (attached.accepts(types) || (ticket.canPick && carriesTask(types))),
    /** What `acceptsDrop` takes: in a codebase chat, a ticket, handed to it; anything else, waiting above the box. */
    drop: (dataTransfer: DataTransfer) => {
      const droppedTicket = ticket.canPick ? readTaskRefDrag(dataTransfer) : null
      if (droppedTicket) return ticket.pick(ticketRefOf(droppedTicket))
      attached.drop(dataTransfer)
    },
  }
}

export type StudioComposer = ReturnType<typeof useStudioComposer>
