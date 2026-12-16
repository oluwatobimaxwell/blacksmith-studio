import {
  projectSessionsDesignReviewNotesCreate,
  projectSessionsDesignReviewNotesDrawingCreate,
  projectSessionsDesignReviewNotesStateCreate,
  projectSessionsDesignReviewRetrieve,
  projectSessionsDesignReviewRetrieveQueryKey,
  projectSessionsDesignReviewVerdictCreate,
  tasksDesignReviewNotesCreate,
  tasksDesignReviewNotesDrawingCreate,
  tasksDesignReviewNotesStateCreate,
  tasksDesignReviewRetrieve,
  tasksDesignReviewRetrieveQueryKey,
  tasksDesignReviewVerdictCreate,
  type DesignNoteInputRequest,
  type DesignNoteMoveInputRequest,
  type DesignNoteRedrawInputRequest,
  type DesignReviewInputRequest,
  type DesignReviewState,
} from '@blacksmith/api'
import type { ChatTarget } from './chat-target'

const sure = { throwOnError: true } as const

/** A ticket's or a chat's design review: its verdicts and its notes. The one place that chooses the ticket's
 *  endpoints or the session's; every call answers with the review as it stands after. */
export interface ChatDesignEndpoints {
  reviewKey: readonly unknown[]
  review: (signal?: AbortSignal) => Promise<DesignReviewState>
  give: (body: DesignReviewInputRequest) => Promise<DesignReviewState>
  write: (body: DesignNoteInputRequest) => Promise<DesignReviewState>
  move: (noteId: string, body: DesignNoteMoveInputRequest) => Promise<DesignReviewState>
  redraw: (noteId: string, body: DesignNoteRedrawInputRequest) => Promise<DesignReviewState>
}

export function chatDesignEndpoints(target: ChatTarget): ChatDesignEndpoints {
  if (target.kind === 'task') {
    const path = { id: target.taskId }
    return {
      reviewKey: tasksDesignReviewRetrieveQueryKey({ path }),
      review: async (signal) => (await tasksDesignReviewRetrieve({ path, signal, ...sure })).data,
      give: async (body) => (await tasksDesignReviewVerdictCreate({ path, body, ...sure })).data,
      write: async (body) => (await tasksDesignReviewNotesCreate({ path, body, ...sure })).data,
      move: async (noteId, body) =>
        (await tasksDesignReviewNotesStateCreate({ path: { ...path, note_id: noteId }, body, ...sure })).data,
      redraw: async (noteId, body) =>
        (await tasksDesignReviewNotesDrawingCreate({ path: { ...path, note_id: noteId }, body, ...sure })).data,
    }
  }
  const path = { id: target.sessionId }
  return {
    reviewKey: projectSessionsDesignReviewRetrieveQueryKey({ path }),
    review: async (signal) => (await projectSessionsDesignReviewRetrieve({ path, signal, ...sure })).data,
    give: async (body) => (await projectSessionsDesignReviewVerdictCreate({ path, body, ...sure })).data,
    write: async (body) => (await projectSessionsDesignReviewNotesCreate({ path, body, ...sure })).data,
    move: async (noteId, body) =>
      (await projectSessionsDesignReviewNotesStateCreate({ path: { ...path, note_id: noteId }, body, ...sure })).data,
    redraw: async (noteId, body) =>
      (await projectSessionsDesignReviewNotesDrawingCreate({ path: { ...path, note_id: noteId }, body, ...sure })).data,
  }
}
