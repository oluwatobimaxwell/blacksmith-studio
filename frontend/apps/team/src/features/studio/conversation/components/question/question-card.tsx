import { memo } from 'react'
import type { AskedQuestion } from '@blacksmith/common'
import { AnsweredQuestionCard } from './answered-question-card'
import { OpenQuestionCard } from './open-question-card'
import { useQuestions } from './questions-context'
import { SettlesIn } from '../settles-in'

interface Props {
  /** The `AskUserQuestion` call it is. */
  questionRef: string
  question: AskedQuestion
}

/** Questions the teammate put to the developer in one call: answered here while its reply waits on them, and showing
 *  what they were answered with after. */
export const QuestionCard = memo(function QuestionCard({ questionRef, question }: Props) {
  const questions = useQuestions()
  if (questions.isOpen(questionRef)) return <OpenQuestionCard questionRef={questionRef} question={question} />
  return (
    <SettlesIn isFresh={questions.isJustAnswered(questionRef)}>
      <AnsweredQuestionCard question={question} answer={questions.answers[questionRef] ?? null} />
    </SettlesIn>
  )
})
