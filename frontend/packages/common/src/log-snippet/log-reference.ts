import type { ConversationReference } from '@blacksmith/ui-kit'
import type { LogSnippet } from './log-snippet'

/** Log lines a message handed over, as the card it shows as above its words: which log and lines, and of what. */
export const logReference = (snippet: LogSnippet, index: number): ConversationReference => ({
  id: `log:${index}:${snippet.key}`,
  title: `${snippet.title} · ${snippet.range}`,
  detail: snippet.note ? `${snippet.note} · ${snippet.where}` : snippet.where,
  kind: 'log',
})
