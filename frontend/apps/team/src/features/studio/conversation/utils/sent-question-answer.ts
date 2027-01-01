import type { QuestionAnswerInputRequest } from '@blacksmith/api'
import { questionAnswerOf, type QuestionAnswer } from '@blacksmith/common'

/** The answer the developer just sent, read as its `answer` step will be, so the question shows as settled before
 *  that step reaches the chat. */
export function sentQuestionAnswer(questionRef: string, body: QuestionAnswerInputRequest): QuestionAnswer {
  return questionAnswerOf({
    question: questionRef,
    answers: body.answers,
    annotations: body.annotations,
    approved: body.approve,
    note: body.note,
    skipped: body.skip,
  })!
}
