import type { ConversationQuote } from '@blacksmith/ui-kit'

const ABOUT = 'The text it is about: '
const THREAD = 'This is comment '
const ANSWER = '. Answer in it: suggest the change with `suggest_change`, or reply with `reply_to_comment`.'

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const SENT = new RegExp(
  `^([\\s\\S]*?)\\n\\n${escaped(ABOUT)}"([\\s\\S]*)"\\n\\n${escaped(THREAD)}[\\w-]+${escaped(ANSWER)}$`,
)

/** A comment as the agent is asked it: the change wanted, the text it is about, and the comment to answer in. */
export function commentRequest(note: string, quote: string, threadId: string): string {
  return [note, `${ABOUT}"${quote}"`, `${THREAD}${threadId}${ANSWER}`].join('\n\n')
}

/** A message `commentRequest` wrote, read back: the text it is about, quoted, and the note alone as its words. Any
 *  other message comes back as it is. */
export function commentInMessage(text: string): { quote: ConversationQuote | null; text: string } {
  const sent = SENT.exec(text)
  if (!sent) return { quote: null, text }
  return { quote: { label: 'Comment on', text: sent[2] ?? '' }, text: sent[1] ?? '' }
}
