import {
  projectSessionsBranchEntriesRetrieveQueryKey,
  projectSessionsBranchFileRetrieveQueryKey,
  projectSessionsBranchFileSaveCreate,
  projectSessionsBranchSyncCreate,
  projectSessionsBranchSyncRetrieve,
  projectSessionsBranchSyncRetrieveQueryKey,
  projectSessionsFileChangeRetrieve,
  projectSessionsFileChangeRetrieveQueryKey,
  projectSessionsPrFilesListQueryKey,
  projectSessionsPrFixConflictsCreate,
  projectSessionsPrMergeCreate,
  projectSessionsPrStatusRefreshCreate,
  projectSessionsPrStatusRetrieve,
  projectSessionsPrStatusRetrieveQueryKey,
  projectSessionsPushesList,
  projectSessionsPushesListQueryKey,
  projectSessionsPushesUndoCreate,
  projectSessionsReviewsList,
  projectSessionsReviewsListQueryKey,
  tasksBranchEntriesRetrieveQueryKey,
  tasksBranchFileRetrieveQueryKey,
  tasksBranchFileSaveCreate,
  tasksBranchSyncCreate,
  tasksBranchSyncRetrieve,
  tasksBranchSyncRetrieveQueryKey,
  tasksFileChangeRetrieve,
  tasksFileChangeRetrieveQueryKey,
  tasksPrFilesListQueryKey,
  tasksPrFixConflictsCreate,
  tasksPrMergeCreate,
  tasksPrStatusRefreshCreate,
  tasksPrStatusRetrieve,
  tasksPrStatusRetrieveQueryKey,
  tasksPushesList,
  tasksPushesListQueryKey,
  tasksPushesUndoCreate,
  tasksReviewsList,
  tasksReviewsListQueryKey,
  type BranchFileSaveQueued,
  type BranchFileSaveRequest,
  type BranchSync,
  type TaskMessage,
  type TaskPrFile,
  type TaskPrStatus,
  type TaskPush,
  type TaskReviewRound,
} from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { withoutQuery } from './utils/query-key-prefix'

const sure = { throwOnError: true } as const

/** The work on a ticket's or a chat's branch: its turns' pushes, its machine against GitHub, its pull request. The
 *  one place that chooses the ticket's endpoints or the session's. */
export interface ChatWorkEndpoints {
  pushesKey: readonly unknown[]
  pushes: (signal?: AbortSignal) => Promise<TaskPush[]>
  undoPush: (pushId: string) => Promise<TaskMessage>
  branchSyncKey: readonly unknown[]
  branchSync: (signal?: AbortSignal) => Promise<BranchSync>
  syncBranch: () => Promise<BranchSync>
  /** Queue a file's save into the machine; how it went comes on the project's channel. */
  saveFile: (body: BranchFileSaveRequest) => Promise<BranchFileSaveQueued>
  fileChangeKey: (path: string) => readonly unknown[]
  fileChange: (path: string, signal?: AbortSignal) => Promise<TaskPrFile>
  prStatusKey: readonly unknown[]
  prStatus: (signal?: AbortSignal) => Promise<TaskPrStatus>
  refreshPrStatus: () => Promise<TaskPrStatus>
  /** A ticket's merges at once; a chat's asks its teammate to, for its own or one of its tickets' (`ticket`, its id). */
  mergePr: (ticket?: string) => Promise<unknown>
  fixPrConflicts: () => Promise<TaskMessage>
  reviewsKey: readonly unknown[]
  reviews: (signal?: AbortSignal) => Promise<TaskReviewRound[]>
  /** Every read of the branch's code, the change and the pushes, whichever file, push or query: read again when a
   *  turn pushes or the machine's tree is read. */
  codeKeys: readonly unknown[][]
}

export function chatWorkEndpoints(target: ChatTarget): ChatWorkEndpoints {
  if (target.kind === 'task') {
    const path = { id: target.taskId }
    return {
      pushesKey: tasksPushesListQueryKey({ path }),
      pushes: async (signal) => (await tasksPushesList({ path, signal, ...sure })).data,
      undoPush: async (pushId) => (await tasksPushesUndoCreate({ path: { ...path, push_id: pushId }, ...sure })).data,
      branchSyncKey: tasksBranchSyncRetrieveQueryKey({ path }),
      branchSync: async (signal) => (await tasksBranchSyncRetrieve({ path, signal, ...sure })).data,
      syncBranch: async () => (await tasksBranchSyncCreate({ path, ...sure })).data,
      saveFile: async (body) => (await tasksBranchFileSaveCreate({ path, body, ...sure })).data,
      fileChangeKey: (file) => tasksFileChangeRetrieveQueryKey({ path, query: { path: file } }),
      fileChange: async (file, signal) =>
        (await tasksFileChangeRetrieve({ path, query: { path: file }, signal, ...sure })).data,
      prStatusKey: tasksPrStatusRetrieveQueryKey({ path }),
      prStatus: async (signal) => (await tasksPrStatusRetrieve({ path, signal, ...sure })).data,
      refreshPrStatus: async () => (await tasksPrStatusRefreshCreate({ path, ...sure })).data,
      mergePr: async () => (await tasksPrMergeCreate({ path, ...sure })).data,
      fixPrConflicts: async () => (await tasksPrFixConflictsCreate({ path, ...sure })).data,
      reviewsKey: tasksReviewsListQueryKey({ path }),
      reviews: async (signal) => (await tasksReviewsList({ path, signal, ...sure })).data,
      codeKeys: [
        tasksBranchEntriesRetrieveQueryKey({ path }),
        tasksBranchFileRetrieveQueryKey({ path }),
        withoutQuery(tasksFileChangeRetrieveQueryKey({ path, query: { path: '' } })),
        tasksPrFilesListQueryKey({ path }),
        tasksPushesListQueryKey({ path }),
      ],
    }
  }
  const path = { id: target.sessionId }
  return {
    pushesKey: projectSessionsPushesListQueryKey({ path }),
    pushes: async (signal) => (await projectSessionsPushesList({ path, signal, ...sure })).data,
    undoPush: async (pushId) =>
      (await projectSessionsPushesUndoCreate({ path: { ...path, push_id: pushId }, ...sure })).data,
    branchSyncKey: projectSessionsBranchSyncRetrieveQueryKey({ path }),
    branchSync: async (signal) => (await projectSessionsBranchSyncRetrieve({ path, signal, ...sure })).data,
    syncBranch: async () => (await projectSessionsBranchSyncCreate({ path, ...sure })).data,
    saveFile: async (body) => (await projectSessionsBranchFileSaveCreate({ path, body, ...sure })).data,
    fileChangeKey: (file) => projectSessionsFileChangeRetrieveQueryKey({ path, query: { path: file } }),
    fileChange: async (file, signal) =>
      (await projectSessionsFileChangeRetrieve({ path, query: { path: file }, signal, ...sure })).data,
    prStatusKey: projectSessionsPrStatusRetrieveQueryKey({ path }),
    prStatus: async (signal) => (await projectSessionsPrStatusRetrieve({ path, signal, ...sure })).data,
    refreshPrStatus: async () => (await projectSessionsPrStatusRefreshCreate({ path, ...sure })).data,
    mergePr: async (ticket) =>
      (await projectSessionsPrMergeCreate({ path, body: ticket ? { ticket } : {}, ...sure })).data,
    fixPrConflicts: async () => (await projectSessionsPrFixConflictsCreate({ path, ...sure })).data,
    reviewsKey: projectSessionsReviewsListQueryKey({ path }),
    reviews: async (signal) => (await projectSessionsReviewsList({ path, signal, ...sure })).data,
    codeKeys: [
      projectSessionsBranchEntriesRetrieveQueryKey({ path }),
      projectSessionsBranchFileRetrieveQueryKey({ path }),
      withoutQuery(projectSessionsFileChangeRetrieveQueryKey({ path, query: { path: '' } })),
      projectSessionsPrFilesListQueryKey({ path }),
      projectSessionsPushesListQueryKey({ path }),
    ],
  }
}
