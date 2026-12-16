import { useState } from 'react'
import type { QuestionAnswerInputRequest } from '@blacksmith/api'
import type { AskedQuestion } from '@blacksmith/common'
import { OTHER_OPTION } from '../utils/other-option'
import { draftAnswer, questionAnswerBody } from '../utils/question-answer-body'
import { EMPTY_DRAFT, type QuestionDraft } from '../utils/question-draft'

/** Answering a call's questions on its card: an option, several, or their own words for each, with a note beside any;
 *  nothing goes until every question has an answer and they submit. */
export function useQuestionForm(asked: AskedQuestion, onSubmit: (body: QuestionAnswerInputRequest) => void) {
  const [drafts, setDrafts] = useState<Record<string, QuestionDraft>>({})
  const draftOf = (question: string) => drafts[question] ?? EMPTY_DRAFT
  const change = (question: string, patch: Partial<QuestionDraft>) =>
    setDrafts((all) => ({ ...all, [question]: { ...(all[question] ?? EMPTY_DRAFT), ...patch } }))
  const canSubmit = asked.questions.every(({ question }) => draftAnswer(drafts[question]) !== '')

  return {
    draftOf,
    /** The radio's value for a question that takes one option: its label, or Other. */
    pickOne: (question: string, value: string) =>
      change(question, value === OTHER_OPTION ? { picked: [], isOther: true } : { picked: [value], isOther: false }),
    /** The checkboxes' values for a question that takes several: labels, and Other among them. */
    pickMany: (question: string, values: string[]) =>
      change(question, {
        picked: values.filter((value) => value !== OTHER_OPTION),
        isOther: values.includes(OTHER_OPTION),
      }),
    writeOther: (question: string, other: string) => change(question, { other, isOther: true }),
    writeNotes: (question: string, notes: string) => change(question, { notes }),
    isAnswered: (question: string) => draftAnswer(drafts[question]) !== '',
    canSubmit,
    submit: () => {
      if (canSubmit) onSubmit(questionAnswerBody(asked, drafts))
    },
  }
}

export type QuestionForm = ReturnType<typeof useQuestionForm>
