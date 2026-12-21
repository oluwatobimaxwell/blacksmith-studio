import { docsInMessage } from '@blacksmith/common/docs-screen'
import { commentInMessage } from '@blacksmith/common/utils/comment-request'
import { logsInMessage } from '@blacksmith/common/log-snippet'
import { parseMessage } from '../../composer/utils/code-references'
import { skillInMessage } from '../../composer/utils/skill-command-match'
import { threatsInMessage } from '../../composer/utils/threats-message'
import { taskBriefInMessage } from './task-brief'
import { choiceOf } from './answer-text'
import { notesInMessage } from './notes-in-message'
import { appRequestInMessage } from './app-request-in-message'
import { pickedElementInMessage } from '@/features/docs/utils/picked-element-in-message'

/** A developer's message read back for its bubble: the code and notes it points at, the threats, artifacts, log lines or
 *  the ticket it hands on, the comment it sends, the app and element it asks a change of, the skill it runs, the option it chose when it answers a question, and the words left. */
export function ownerMessage(body: string) {
  const { logs, text: words } = logsInMessage(body)
  const notes = notesInMessage(words)
  const message = parseMessage(notes.body)
  const { threats, text: afterThreats } = threatsInMessage(message.text)
  const { docs, text: afterDocs } = docsInMessage(afterThreats)
  const { quote: comment, text: afterComment } = commentInMessage(afterDocs)
  const { brief, text: afterBrief } = taskBriefInMessage(afterComment)
  const { element, text: afterElement } = pickedElementInMessage(afterBrief)
  const { app, text: said } = appRequestInMessage(afterElement)
  const text = [notes.command, said].filter(Boolean).join(' ')
  return {
    message,
    designNotes: notes.designNotes,
    threats,
    docs,
    logs,
    comment,
    brief,
    /** The app the message asks a change of, and the element on it, picked. */
    app,
    element,
    text,
    ran: skillInMessage(text),
    chose: choiceOf(text),
  }
}
