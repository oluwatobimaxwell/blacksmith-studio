import { createContext, useContext, type ReactNode } from 'react'
import type { ConversationMessage, MessageFooterRenderer } from '@blacksmith/ui-kit'

export interface MessageFooter {
  renderMessageFooter?: MessageFooterRenderer
  /** A form under a message is open, so the composer steps aside and leaves one place to write. */
  isAnswering?: boolean
}

/** A hook giving what goes under a thread's messages. */
export type UseMessageFooter = (messages: ConversationMessage[]) => MessageFooter

const NO_FOOTER: MessageFooter = {}

const MessageFooterContext = createContext<UseMessageFooter>(() => NO_FOOTER)

/** Declares, once at the app's root, what this app puts under messages. `useFooter` must not change between renders. */
export function MessageFooterProvider({ useFooter, children }: { useFooter: UseMessageFooter; children: ReactNode }) {
  return <MessageFooterContext.Provider value={useFooter}>{children}</MessageFooterContext.Provider>
}

/** What this app puts under the thread's messages, if anything. */
export function useMessageFooter(messages: ConversationMessage[]): MessageFooter {
  const useFooter = useContext(MessageFooterContext)
  return useFooter(messages)
}
