import {
  projectSessionsQuestionsAnswerCreate,
  tasksQuestionsAnswerCreate,
  type QuestionAnswerInputRequest,
} from '@blacksmith/api'
import type { ChatTarget } from './chat-target'

const sure = { throwOnError: true } as const

/** Answering a question a ticket's or a chat's teammate is waiting on: the one place that chooses the ticket's
 *  endpoint or the session's. */
export function chatQuestionEndpoints(target: ChatTarget) {
  return {
    answer: async (questionRef: string, body: QuestionAnswerInputRequest): Promise<void> => {
      if (target.kind === 'task') {
        await tasksQuestionsAnswerCreate({ path: { id: target.taskId, question_id: questionRef }, body, ...sure })
        return
      }
      await projectSessionsQuestionsAnswerCreate({
        path: { id: target.sessionId, question_id: questionRef },
        body,
        ...sure,
      })
    },
  }
}
