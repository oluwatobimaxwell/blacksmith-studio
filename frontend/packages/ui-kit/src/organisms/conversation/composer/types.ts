import type { LeadingCommand } from '../../../molecules/command-input'
import { type ReactNode, type RefObject } from 'react'

export interface ComposerSendPayload {
  text: string
  attachments: File[]
}

export interface ComposerAttachmentOption {
  id: string
  label: string
  /** Lucide-style icon node rendered to the left of the label. */
  icon?: ReactNode
  /** MIME-type filter applied to the file picker when this option is
   *  selected (e.g. `'image/*'`, `'application/pdf'`). */
  accept?: string
}

/** The attach button's part, for a caller that draws its own `+` (`renderAttach`). */
export interface ComposerAttach {
  /** Opens the file picker, narrowed to `accept` where given. */
  open: (accept?: string) => void
  /** Attaching is off, or the message already holds as many files as it can. */
  isDisabled: boolean
}

export interface ComposerMentionApi {
  /** Replace the `@<query>` token at the caret with `formatted`
   *  (e.g. `'@adaeze '` — include the trailing space yourself) and
   *  return focus to the textarea. No-op when no mention is active. */
  insertMention: (formatted: string) => void
}

/** Something other than files the composer takes when it is dropped on it: a file dragged from a code tree, say. */
export interface ComposerDropTarget {
  /** Whether a drag carrying these `dataTransfer.types` is one to take. */
  accepts: (types: readonly string[]) => boolean
  onDrop: (dataTransfer: DataTransfer) => void
  /** Over the composer while it is dragged on: "Drop to reference". */
  label: string
  icon?: ReactNode
  /** Something is held over the composer by a drag the browser does not carry, such as a board's: it shows as one of
   *  its own would. */
  isHeld?: boolean
}

export interface ComposerProps {
  placeholder?: string
  /** A message the user might send next, shown in place of `placeholder` while the box is empty: Tab writes it in. */
  suggestion?: string
  disabled?: boolean
  /** Short reason shown beneath the field when `disabled` is true. */
  disabledReason?: string
  /** True while the parent is awaiting a server response. Send button
   *  shows a spinner, or morphs to a Stop button if `onStop` is set. */
  isSending?: boolean

  /** Called when the user submits. */
  onSend: (payload: ComposerSendPayload) => void | Promise<void>
  /** If provided, a Stop button replaces Send while `isSending` is true. */
  onStop?: () => void

  /** Render a ↵ Send keyboard hint in the status line when text is present. */
  showKeyboardHint?: boolean

  /** localStorage key for the in-progress draft, so an unsent message
   *  survives navigation and reload. One key per thread. Leave unset to
   *  keep the draft in memory only. */
  persistDraftKey?: string | null

  /** The draft, when the parent owns it: a draft that starts filled in,
   *  or one the parent reads outside `onSend`. Pair with `onChange`;
   *  `persistDraftKey` is then ignored. */
  value?: string
  onChange?: (value: string) => void

  /** Allow file attachments via the `+` button, drag-and-drop, and paste.
   *  Pass `true` for any file, or a MIME-type string (e.g.
   *  `'image/*,application/pdf'`) to constrain the default picker. */
  allowAttachments?: boolean | string
  /** When set, the `+` button opens a menu of these options instead of
   *  the file picker directly. Picking an option applies its `accept`
   *  filter before opening the picker. */
  attachmentOptions?: ComposerAttachmentOption[]
  /** Draws the `+` in the tray's corner instead of the kit's own, such as a menu with more in it than files. */
  renderAttach?: (attach: ComposerAttach) => ReactNode
  /** Cap on number of attachments. Defaults to 4. */
  maxAttachments?: number
  /** Cap on individual file size in bytes. Rejected files surface in the
   *  status line. */
  maxFileSize?: number
  /** A smaller cap for pictures, in bytes. */
  maxImageSize?: number

  /** Optional character cap. When the draft is ≥80% of `maxLength`, a
   *  counter appears in the status line. */
  maxLength?: number

  /** Fires whenever the draft starts with `/`. Receives the query *after*
   *  the slash (may be empty), or `null` when the user stops typing a
   *  slash command. Parents wire their own command-palette overlay. */
  onSlashCommand?: (query: string | null) => void
  /** The command the draft may start with, such as a skill's `/write-artifact`: highlighted when it does, telling what
   *  it does on hover. */
  command?: LeadingCommand | null

  /** Min row height for the textarea. Defaults to 1. */
  minRows?: number
  /** Max row height before the textarea starts to scroll. Defaults to 8. */
  maxRows?: number

  /** Rendered between `+` and the right tray. Use for context chips
   *  (mode pickers, persona toggles, etc.). Not drawn in the `inline`
   *  layout, which has `footer` for them. */
  leftTray?: ReactNode
  /** `stacked`: the box over a tray of tools. `inline`: one row, `+`,
   *  the box, then the right tray and send, the box growing upward as
   *  it fills, with the tools under the card in `footer`. */
  layout?: 'stacked' | 'inline'
  /** Under the card, outside it: what is set for the message, such as
   *  the branch or the model. */
  footer?: ReactNode
  /** Rendered on the right of the tray, before the mic/send buttons.
   *  Use for model selectors and similar. */
  rightTray?: ReactNode

  /** If provided, a microphone button is rendered before the send button. */
  onVoiceInput?: () => void
  /** When true, the mic button shows active (recording) styling. */
  isRecording?: boolean

  /** Fires whenever the caret sits at the end of an `@<query>` token.
   *  Receives the partial query (may be `''` right after `@` is typed),
   *  or `null` when the user moves the caret away. Parents wire their
   *  own mention picker overlay against `floatingPanel`. */
  onMention?: (query: string | null) => void
  /** Imperative handle the parent can use to insert a picked mention
   *  back into the draft, replacing the `@<query>` at the cursor. */
  mentionApiRef?: RefObject<ComposerMentionApi | null>
  /** Renders absolutely above the composer card. Use it to overlay a
   *  mention/command picker driven by `onMention`. */
  floatingPanel?: ReactNode
  /** Rendered inside the card, above the input and ruled off from it:
   *  context that belongs with what is being written. */
  header?: ReactNode
  /** Chips of what the message is about, above the input beside any files: code it points at, say. Not ruled off,
   *  unlike `header`: it is part of the message. */
  context?: ReactNode
  /** The message can be sent with no words or files, because `context` holds something to send. */
  hasContext?: boolean
  /** A drop the composer takes besides files. */
  dropTarget?: ComposerDropTarget
  /** Takes the cursor when it mounts: for a composer opened on purpose, like a comment on picked lines. */
  autoFocus?: boolean
  /** Each new value puts the cursor at the end of the box: for when the box is filled from elsewhere. */
  focusSignal?: number
  /** What the send button says to a screen reader: "Send to Maya". "Send message" by default. */
  sendLabel?: string
}

export interface InternalAttachment {
  id: string
  file: File
  /** Object URL for image previews. Tracked so we can revoke on remove. */
  previewUrl?: string
}

export const LINE_HEIGHT_PX = 20
export const TEXTAREA_PAD_Y_PX = 2
