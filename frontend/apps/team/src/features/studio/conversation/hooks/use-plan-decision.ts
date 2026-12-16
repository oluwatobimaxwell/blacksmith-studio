import { useState } from 'react'
import { useQuestions } from '../components/question/questions-context'

/** Deciding on a plan the teammate's reply waits on: approving it, so it builds the plan in the same reply, or sending
 *  it back with what to change, so it plans again; or skipping it. */
export function usePlanDecision(planRef: string) {
  const questions = useQuestions()
  const [isSendingBack, setSendingBack] = useState(false)
  const [note, setNote] = useState('')
  const canSendBack = note.trim().length > 0

  return {
    isSending: questions.isSending(planRef),
    errorMessage: questions.errorMessage,
    isSendingBack,
    note,
    setNote,
    canSendBack,
    startSendingBack: () => setSendingBack(true),
    cancelSendingBack: () => setSendingBack(false),
    approve: () => questions.answer(planRef, { approve: true }),
    sendBack: () => {
      if (canSendBack) questions.answer(planRef, { note: note.trim() })
    },
    skip: () => questions.skip(planRef),
  }
}
