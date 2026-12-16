import type { QuestionAnswer } from '@blacksmith/common'
import type { TimelineItem } from './timeline-types'

export interface QuestionAnswers {
  /** The answer to each call's questions, by the call. */
  answers: Record<string, QuestionAnswer>
  /** The calls a reply still waits on: asked in a session that is open, and not answered yet. */
  openRefs: string[]
}

/** Each question or plan card's answer, and the ones still waiting on the developer. A message sent mid-turn splits a turn, so
 *  an answer can land in a later part than its question: they are matched across the chat. */
export function questionAnswers(items: readonly TimelineItem[]): QuestionAnswers {
  const answers: Record<string, QuestionAnswer> = {}
  const live: string[] = []
  for (const item of items) {
    if (item.type !== 'turn') continue
    for (const block of item.blocks) {
      if (block.type === 'answer') answers[block.answer.questionRef] = block.answer
      else if ((block.type === 'question' || block.type === 'plan') && block.ref && item.isLive) live.push(block.ref)
    }
  }
  return { answers, openRefs: live.filter((ref) => !answers[ref]) }
}
