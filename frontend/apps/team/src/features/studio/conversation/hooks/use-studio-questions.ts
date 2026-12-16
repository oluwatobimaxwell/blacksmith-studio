import { useCallback, useMemo } from 'react'
import type { QuestionAnswerInputRequest } from '@blacksmith/api'
import { useAnswerQuestion, type ChatTarget } from '@/api/hooks/chat'
import { planningNow } from '../utils/planning-now'
import { questionAnswers } from '../utils/question-answers'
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
  const openKey = found.openRefs.join(' ')
  const answeredKey = Object.keys(found.answers).join(' ')
  // An answer never changes once given, so the calls answered say when the answers did.
  const answers = useMemo(() => found.answers, [answeredKey])
  const openRefs = useMemo(() => (openKey ? openKey.split(' ') : []), [openKey])
  const isPlanning = useMemo(() => planningNow(items), [items])
  const { mutate, isPending, variables, errorMessage } = useAnswerQuestion(target)
  const answeringRef = isPending ? (variables?.questionRef ?? null) : null
  const answer = useCallback(
    (questionRef: string, body: QuestionAnswerInputRequest) => mutate({ questionRef, body }),
    [mutate],
  )
  const skip = useCallback((questionRef: string) => mutate({ questionRef, body: { skip: true } }), [mutate])
  const isOpen = useCallback((ref: string) => canAnswer && openRefs.includes(ref), [canAnswer, openRefs])
  const isSending = useCallback((ref: string) => answeringRef === ref, [answeringRef])

  return useMemo(
    () => ({ answers, openRefs, isOpen, isPlanning, answer, skip, isSending, errorMessage }),
    [answers, openRefs, isOpen, isPlanning, answer, skip, isSending, errorMessage],
  )
}

export type StudioQuestions = ReturnType<typeof useStudioQuestions>
