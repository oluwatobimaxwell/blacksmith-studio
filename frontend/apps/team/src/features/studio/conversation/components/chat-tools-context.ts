import { createContext, useContext } from 'react'
import type { ToolUseRenderer } from '@blacksmith/ui-kit'

/** What a chat that carries its tool calls' answers itself, a plain chat, gives the turns it draws: its project, and
 *  how it draws its own tools' cards. Null in a code chat, whose session keeps the answers. */
export interface ChatTools {
  projectId: string
  renderToolUse: ToolUseRenderer
}

export const ChatToolsContext = createContext<ChatTools | null>(null)

export const useChatTools = () => useContext(ChatToolsContext)
