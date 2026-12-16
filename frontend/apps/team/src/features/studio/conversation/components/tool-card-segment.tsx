import type { ContentBlock, ConversationMessage } from '@blacksmith/ui-kit'
import { useChatTools } from './chat-tools-context'

interface Props {
  call: Extract<ContentBlock, { type: 'tool_use' }>
  message: ConversationMessage
}

/** A tool call a plain chat draws as its own card, as the chat draws it; nothing in a chat that draws none. */
export function ToolCardSegment({ call, message }: Props) {
  const tools = useChatTools()
  return <>{tools?.renderToolUse(call, message)}</>
}
