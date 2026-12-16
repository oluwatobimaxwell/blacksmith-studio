import {
  projectSessionsCodeReviewNotesCreate,
  projectSessionsCodeReviewNotesStateCreate,
  projectSessionsCodeReviewRetrieve,
  projectSessionsCodeReviewRetrieveQueryKey,
  tasksCodeReviewNotesCreate,
  tasksCodeReviewNotesStateCreate,
  tasksCodeReviewRetrieve,
  tasksCodeReviewRetrieveQueryKey,
  type CodeNoteInputRequest,
  type CodeReviewState,
  type DesignNoteMoveInputRequest,
} from '@blacksmith/api'
import type { ChatTarget } from './chat-target'

const sure = { throwOnError: true } as const

/** The review comments on a ticket's or a chat's change. The one place that chooses the ticket's endpoints or the
 *  session's; every call answers with the comments as they stand after. */
export interface ChatCodeReviewEndpoints {
  reviewKey: readonly unknown[]
  review: (signal?: AbortSignal) => Promise<CodeReviewState>
  write: (body: CodeNoteInputRequest) => Promise<CodeReviewState>
  move: (noteId: string, body: DesignNoteMoveInputRequest) => Promise<CodeReviewState>
}

export function chatCodeReviewEndpoints(target: ChatTarget): ChatCodeReviewEndpoints {
  if (target.kind === 'task') {
    const path = { id: target.taskId }
    return {
      reviewKey: tasksCodeReviewRetrieveQueryKey({ path }),
      review: async (signal) => (await tasksCodeReviewRetrieve({ path, signal, ...sure })).data,
      write: async (body) => (await tasksCodeReviewNotesCreate({ path, body, ...sure })).data,
      move: async (noteId, body) =>
        (await tasksCodeReviewNotesStateCreate({ path: { ...path, note_id: noteId }, body, ...sure })).data,
    }
  }
  const path = { id: target.sessionId }
  return {
    reviewKey: projectSessionsCodeReviewRetrieveQueryKey({ path }),
    review: async (signal) => (await projectSessionsCodeReviewRetrieve({ path, signal, ...sure })).data,
    write: async (body) => (await projectSessionsCodeReviewNotesCreate({ path, body, ...sure })).data,
    move: async (noteId, body) =>
      (await projectSessionsCodeReviewNotesStateCreate({ path: { ...path, note_id: noteId }, body, ...sure })).data,
  }
}
