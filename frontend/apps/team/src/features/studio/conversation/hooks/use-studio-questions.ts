import { useCallback, useMemo, useState } from 'react'
import type { QuestionAnswerInputRequest } from '@blacksmith/api'
import type { QuestionAnswer } from '@blacksmith/common'
import { useAnswerQuestion, type ChatTarget } from '@/api/hooks/chat'
import { planningNow } from '../utils/planning-now'
import { questionAnswers } from '../utils/question-answers'
import { sentQuestionAnswer } from '../utils/sent-question-answer'
import { type TimelineItem } from '../utils/timeline-types'

interface Args {
  target: ChatTarget
  items: readonly TimelineItem[]
  canAnswer: boolean
}

/** The teammate's questions and plans in the chat: what each was answered with, which ones its reply waits on,
 *  whether it is planning now, and answering, deciding on or skipping one. The same object while none of that
 *  changes, though the chat's items change with every step the teammate takes, so the cards drawn from it do not draw
 *  again. */
export function useStudioQuestions({ target, items, canAnswer }: Args) {
  const found = useMemo(() => questionAnswers(items), [items])
  // What was sent and taken, until its step reaches the chat: the question settles at once rather than coming back.
  const [sent, setSent] = useState<Record<string, QuestionAnswer>>({})
  const openKey = found.openRefs.filter((ref) => !sent[ref]).join(' ')
  // Once its step arrives an answer sent here is the same answer: the key, and the cards, stay as they were.
  const answeredKey = [...new Set([...Object.keys(sent), ...Object.keys(found.answers)])].sort().join(' ')
  // An answer never changes once given, so the calls answered say when the answers did.
  const answers = useMemo(() => ({ ...sent, ...found.answers }), [answeredKey])
  const openRefs = useMemo(() => (openKey ? openKey.split(' ') : []), [openKey])
  const isPlanning = useMemo(() => planningNow(items), [items])
  const { mutate, isPending, variables, errorMessage } = useAnswerQuestion(target)
  const answeringRef = isPending ? (variables?.questionRef ?? null) : null
  const answer = useCallback(
    (questionRef: string, body: QuestionAnswerInputRequest) =>
      mutate(
        { questionRef, body },
        { onSuccess: () => setSent((was) => ({ ...was, [questionRef]: sentQuestionAnswer(questionRef, body) })) },
      ),
    [mutate],
  )
  const skip = useCallback((questionRef: string) => answer(questionRef, { skip: true }), [answer])
  const isJustAnswered = useCallback((ref: string) => Boolean(sent[ref]), [sent])
  const isOpen = useCallback((ref: string) => canAnswer && openRefs.includes(ref), [canAnswer, openRefs])
  const isSending = useCallback((ref: string) => answeringRef === ref, [answeringRef])

  return useMemo(
    () => ({ answers, openRefs, isOpen, isJustAnswered, isPlanning, answer, skip, isSending, errorMessage }),
    [answers, openRefs, isOpen, isJustAnswered, isPlanning, answer, skip, isSending, errorMessage],
  )
}

export type StudioQuestions = ReturnType<typeof useStudioQuestions>
