import { createContext } from 'react'
import type { ChatView } from './chat-view'

/** The page a conversation's messages are sent from, set around the conversation by whoever knows it: each message
 *  sent within says it, for the agent to be told. None outside a page that says which it is. */
export const MessageViewContext = createContext<ChatView | undefined>(undefined)
