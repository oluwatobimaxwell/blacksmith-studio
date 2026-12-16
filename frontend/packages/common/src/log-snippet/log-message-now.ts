import type { LogSnippet } from './log-snippet'
import { logsMessage } from './logs-message'

/** A message sending log lines on their own now: what was asked of them as its words, the lines under them. */
export function logMessageNow({ note = '', ...snippet }: LogSnippet): string {
  return logsMessage([snippet], note)
}
