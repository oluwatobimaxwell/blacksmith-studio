import type { QuestionAnswerInputRequest } from '@blacksmith/api'
import type { AskedQuestion } from '@blacksmith/common'
import type { QuestionDraft } from './question-draft'

/** What an item's draft answers: the labels picked, then their own words, joined as Claude Code joins them. */
export function draftAnswer(draft: QuestionDraft | undefined): string {
  if (!draft) return ''
  const own = draft.isOther ? draft.other.trim() : ''
  return [...draft.picked, own].filter(Boolean).join(', ')
}

/** The drafts as the teammate is handed them: an answer by question, and a note beside any that has one. */
export function questionAnswerBody(
  asked: AskedQuestion,
  drafts: Record<string, QuestionDraft>,
): QuestionAnswerInputRequest {
  const answers: Record<string, string> = {}
  const annotations: Record<string, { notes: string }> = {}
  for (const { question } of asked.questions) {
    answers[question] = draftAnswer(drafts[question])
    const notes = drafts[question]?.notes.trim()
    if (notes) annotations[question] = { notes }
  }
  return { answers, annotations }
}
