import type { ContentBlock, ConversationMessage } from '@blacksmith/ui-kit'
import { commentInMessage } from './comment-request'
import { docReference } from '../docs-screen/utils/doc-reference'
import { docsInMessage } from '../docs-screen/utils/docs-message'
import { logReference } from '../log-snippet/log-reference'
import { logsInMessage } from '../log-snippet/logs-message'

/** A message about docs or log lines handed to the chat, with them taken out of its words to show as cards above
 *  them; a comment sent to the agent shows its note, with the text it is about quoted above. */
export function withMessageReferences(message: ConversationMessage): ConversationMessage {
  const at = message.contentBlocks.findIndex((block) => block.type === 'text')
  const block = message.contentBlocks[at]
  if (!block || block.type !== 'text') return message
  const { logs, text: words } = logsInMessage(block.text)
  const { docs, text: afterDocs } = docsInMessage(words)
  const { quote, text } = commentInMessage(afterDocs)
  if (!docs.length && !logs.length && !quote) return message
  const contentBlocks = message.contentBlocks
    .map((each, index): ContentBlock => (index === at ? { ...block, text } : each))
    .filter((each) => each.type !== 'text' || each.text)
  return {
    ...message,
    contentBlocks,
    references: [...docs.map((doc, index) => docReference(doc, index)), ...logs.map(logReference)],
    quote: quote ?? undefined,
  }
}
