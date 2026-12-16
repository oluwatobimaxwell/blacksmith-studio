import type { TaskMessage } from '@blacksmith/api'
import { logsInMessage, type LogSnippet } from '@blacksmith/common/log-snippet'

/** The log lines handed to the chat in its messages, the latest first. */
export function chatLogs(messages: readonly TaskMessage[]): LogSnippet[] {
  return [...messages].reverse().flatMap((message) => logsInMessage(message.body).logs)
}
