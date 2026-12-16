import { createContext, useContext, type ReactNode } from 'react'
import type { ConversationMessage } from '@blacksmith/ui-kit'
import type { UseConversationThreadResult } from '../hooks'

export interface ConversationScreenContextValue {
  /** Resolved id of the conversation the screen is bound to. */
  conversationId: string | null
  /** True while the conversation is being looked up or created. */
  isBootstrapping: boolean
  /** True while the message history is loading from the server. */
  isLoadingMessages: boolean
  /** True while a send is in flight. */
  isSending: boolean
  /** All messages, including optimistic ones. Useful for derived state. */
  messages: ConversationMessage[]
  /** Send a plain-text message into the thread. */
  send: (text: string) => Promise<void>
  /** Underlying thread interface for advanced cases. */
  thread: UseConversationThreadResult
}

const ConversationScreenContext = createContext<ConversationScreenContextValue | null>(null)

export function ConversationScreenProvider({
  value,
  children,
}: {
  value: ConversationScreenContextValue
  children: ReactNode
}) {
  return <ConversationScreenContext.Provider value={value}>{children}</ConversationScreenContext.Provider>
}

/**
 * Reads the conversation-screen context. Use inside any slot rendered
 * under `<ConversationScreen>` (empty state, detail panel, custom
 * tool_use renderers) to wire up sends / observe messages without
 * prop-drilling.
 */
export function useConversationScreenContext(): ConversationScreenContextValue {
  const ctx = useContext(ConversationScreenContext)
  if (!ctx) {
    throw new Error('useConversationScreenContext must be used inside <ConversationScreen>.')
  }
  return ctx
}
