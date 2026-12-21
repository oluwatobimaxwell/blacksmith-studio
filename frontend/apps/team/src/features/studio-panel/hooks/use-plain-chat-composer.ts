import type { ComposerSendPayload } from '@blacksmith/ui-kit'
import { draftActions, useDraftKey } from '@/stores'
import { plainChatDraftId } from '../utils/panel-keys'
import type { PlainChatAttached } from './use-plain-chat-attached'

interface Args {
  chatId: string
  attached: PlainChatAttached
  /** Sends a message to the chat, with its files. */
  send: (payload: ComposerSendPayload) => Promise<void>
  /** Why the person cannot write here now, or empty when they can. */
  disabledReason?: string
}

/** Writing to a plain chat in the studio's box: its own draft, what waits above the box folded into the message sent,
 *  and taken off once it went. */
export function usePlainChatComposer({ chatId, attached, send, disabledReason = '' }: Args) {
  const draftId = plainChatDraftId(useDraftKey(chatId))
  return {
    draftId,
    setDraft: (text: string) => draftActions.set(draftId, text),
    hasContext: attached.hasAny,
    isDisabled: Boolean(disabledReason),
    disabledReason,
    sendDraft: (text: string, files: File[]) => {
      void send({ text: attached.toMessage(text), attachments: files })
      attached.clear()
    },
  }
}

export type PlainChatComposerState = ReturnType<typeof usePlainChatComposer>
