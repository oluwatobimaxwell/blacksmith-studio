import type { ConversationMessage } from '@blacksmith/ui-kit'

/** What each tool call answered, by the call's id, from the results its chat carries back after it. */
export function toolAnswers(messages: readonly ConversationMessage[]): ReadonlyMap<string, string> {
  const answers = new Map<string, string>()
  for (const message of messages) {
    for (const block of message.contentBlocks) {
      if (block.type === 'tool_result') answers.set(block.tool_use_id, block.content)
    }
  }
  return answers
}
