import { useEffect } from 'react'
import type { ComposerSendPayload } from '@blacksmith/ui-kit'
import type { PlainChatAttached } from './use-plain-chat-attached'

/** Sends what was sent from beside the chat into it, each a message of its own, once the chat has loaded. */
export function usePlainChatOutbox(
  attached: PlainChatAttached,
  send: (payload: ComposerSendPayload) => Promise<void>,
  isReady: boolean,
) {
  const { outgoing, takeOutgoing } = attached
  useEffect(() => {
    if (!isReady || !outgoing.length) return
    takeOutgoing().reduce((done, text) => done.then(() => send({ text, attachments: [] })), Promise.resolve())
  }, [isReady, outgoing, takeOutgoing, send])
}
