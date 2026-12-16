import { useApiMutation, type QuestionAnswerInputRequest } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatQuestionEndpoints } from './chat-question-endpoints'

/** The developer's answers to a question the teammate is waiting on, or a skip: its reply goes on with them. The
 *  answer comes back on the run's trail, which redraws the card. */
export function useAnswerQuestion(target: ChatTarget) {
  const api = chatQuestionEndpoints(target)
  return useApiMutation({
    mutationFn: ({ questionRef, body }: { questionRef: string; body: QuestionAnswerInputRequest }) =>
      api.answer(questionRef, body),
  })
}
