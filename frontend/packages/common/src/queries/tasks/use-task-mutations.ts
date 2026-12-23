import { useQueryClient } from '@tanstack/react-query'
import {
  flowBoardRetrieveQueryKey,
  tasksAssignCreateMutation,
  tasksCreateBranchCreateMutation,
  tasksCreatePrCreateMutation,
  tasksDestroyMutation,
  tasksLinkGithubCreateMutation,
  tasksPrRetrieveQueryKey,
  tasksReReviewCreateMutation,
  tasksRestoreCreateMutation,
  tasksRetrieveQueryKey,
  tasksTransitionCreateMutation,
  tasksUnlockCreateMutation,
  useApiMutation,
  type CreateTaskBranchResponse,
  type CreateTaskPrResponse,
  type TaskStatusEnum,
} from '@blacksmith/api'
import { track } from '../../measurement'
import { queryKeyPrefix } from '../../utils/query-key-prefix'
import { sprintCountsQueryKeyPrefix, sprintsListQueryKeyPrefix } from '../sprints'
import { tasksListQueryKeyPrefix } from './use-tasks-list'

export interface MutateCallbacks {
  onSuccess?: () => void
  onError?: (error: Error) => void
  onSettled?: () => void
}

export const taskInvalidationKeys = () => [
  tasksListQueryKeyPrefix(),
  sprintsListQueryKeyPrefix(),
  sprintCountsQueryKeyPrefix(),
  // A Flow board's counts and waits move with its tickets.
  queryKeyPrefix(flowBoardRetrieveQueryKey({ path: { project_id: '' } })),
]

interface TransitionTaskPayload {
  taskId: string
  status: TaskStatusEnum
  /** Free-form completion note. Required by the backend `done` gate
   *  when the task has no linked PR — pass the user's explanation
   *  through so the transition doesn't 400. */
  completionNote?: string
}

export function useTransitionTask() {
  const queryClient = useQueryClient()
  const mutation = useApiMutation({
    ...tasksTransitionCreateMutation(),
    invalidateKeys: taskInvalidationKeys(),
  })
  return {
    ...mutation,
    mutate: (payload: TransitionTaskPayload, cbs?: MutateCallbacks) =>
      mutation.mutate(
        {
          path: { id: payload.taskId },
          body: {
            status: payload.status,
            ...(payload.completionNote !== undefined ? { completion_note: payload.completionNote } : {}),
          },
        },
        {
          ...cbs,
          onSuccess: () => {
            track('task_transitioned', {
              task: payload.taskId,
              status: payload.status,
            })
            queryClient.invalidateQueries({
              queryKey: tasksRetrieveQueryKey({ path: { id: payload.taskId } }),
            })
            cbs?.onSuccess?.()
          },
        },
      ),
  }
}

/** Permanent. Takes the task's comments and PR links with it — the
 *  audit event survives with a snapshot, nothing else does. */
export function useDeleteTask() {
  const mutation = useApiMutation({
    ...tasksDestroyMutation(),
    invalidateKeys: taskInvalidationKeys(),
  })
  return {
    ...mutation,
    mutate: (taskId: string, cbs?: MutateCallbacks) => mutation.mutate({ path: { id: taskId } }, cbs),
  }
}

/**
 * Pull a set-aside task back onto the board.
 *
 * Its own endpoint rather than a `todo` transition: the status machine
 * refuses a move while the sprint isn't active, and tidying up a
 * finished sprint is exactly when someone reaches for this. It also
 * covers drafts, which were never a legal transition target.
 */
export function useRestoreTask() {
  const mutation = useApiMutation({
    ...tasksRestoreCreateMutation(),
    invalidateKeys: taskInvalidationKeys(),
  })
  return {
    ...mutation,
    mutate: (taskId: string, cbs?: MutateCallbacks) => mutation.mutate({ path: { id: taskId } }, cbs),
  }
}

/** Staff only: open a blueprint task before the one ahead of it is done. */
export function useUnlockTask() {
  const queryClient = useQueryClient()
  const mutation = useApiMutation({
    ...tasksUnlockCreateMutation(),
    invalidateKeys: taskInvalidationKeys(),
  })
  return {
    ...mutation,
    mutate: (taskId: string, cbs?: MutateCallbacks) =>
      mutation.mutate(
        { path: { id: taskId } },
        {
          ...cbs,
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: tasksRetrieveQueryKey({ path: { id: taskId } }) })
            cbs?.onSuccess?.()
          },
        },
      ),
  }
}

interface AssignTaskPayload {
  taskId: string
  /** Numeric project-member id. Pass `null` to unassign — that's the
   *  same wire shape the backend interprets as "clear the field". */
  userId: number | null
}

export function useAssignTask() {
  const mutation = useApiMutation({
    ...tasksAssignCreateMutation(),
    invalidateKeys: taskInvalidationKeys(),
  })
  return {
    ...mutation,
    mutate: (payload: AssignTaskPayload, cbs?: MutateCallbacks) =>
      mutation.mutate(
        {
          path: { id: payload.taskId },
          body: { user_id: payload.userId },
        },
        {
          ...cbs,
          onSuccess: () => {
            track('task_assigned', {
              task: payload.taskId,
              assigned: payload.userId !== null,
            })
            cbs?.onSuccess?.()
          },
        },
      ),
  }
}

export function useReRequestReview() {
  const mutation = useApiMutation({
    ...tasksReReviewCreateMutation(),
    invalidateKeys: taskInvalidationKeys(),
  })
  return {
    ...mutation,
    mutate: (taskId: string, cbs?: MutateCallbacks) => mutation.mutate({ path: { id: taskId } }, cbs),
  }
}

interface LinkTaskGithubPayload {
  taskId: string
  githubBranch?: string
  githubPrUrl?: string
  clear?: boolean
}

export function useLinkTaskGithub() {
  const mutation = useApiMutation({
    ...tasksLinkGithubCreateMutation(),
    invalidateKeys: taskInvalidationKeys(),
  })
  return {
    ...mutation,
    mutate: (payload: LinkTaskGithubPayload, cbs?: MutateCallbacks) =>
      mutation.mutate(
        {
          path: { id: payload.taskId },
          body: payload.clear
            ? { clear: true }
            : {
                github_branch: payload.githubBranch ?? '',
                github_pr_url: payload.githubPrUrl ?? '',
              },
        },
        cbs,
      ),
  }
}

interface CreateTaskBranchPayload {
  taskId: string
  branch: string
  fromBranch?: string
}

interface CreateBranchCallbacks {
  onSuccess?: (data: CreateTaskBranchResponse) => void
  onError?: (error: Error) => void
  onSettled?: () => void
}

export function useCreateTaskBranch() {
  const mutation = useApiMutation({
    ...tasksCreateBranchCreateMutation(),
    invalidateKeys: taskInvalidationKeys(),
  })
  return {
    ...mutation,
    mutate: (payload: CreateTaskBranchPayload, cbs?: CreateBranchCallbacks) =>
      mutation.mutate(
        {
          path: { id: payload.taskId },
          body: {
            branch: payload.branch,
            ...(payload.fromBranch ? { from_branch: payload.fromBranch } : {}),
          },
        },
        cbs,
      ),
  }
}

interface CreateTaskPrPayload {
  taskId: string
  title: string
  body?: string
  base?: string
  draft?: boolean
}

interface CreatePrCallbacks {
  onSuccess?: (data: CreateTaskPrResponse) => void
  onError?: (error: Error) => void
  onSettled?: () => void
}

export function useCreateTaskPr() {
  const queryClient = useQueryClient()
  const mutation = useApiMutation({
    ...tasksCreatePrCreateMutation(),
    invalidateKeys: taskInvalidationKeys(),
  })
  return {
    ...mutation,
    mutate: (payload: CreateTaskPrPayload, cbs?: CreatePrCallbacks) => {
      mutation.mutate(
        {
          path: { id: payload.taskId },
          body: {
            title: payload.title,
            ...(payload.body !== undefined ? { body: payload.body } : {}),
            ...(payload.base !== undefined ? { base: payload.base } : {}),
            ...(payload.draft !== undefined ? { draft: payload.draft } : {}),
          },
        },
        {
          ...cbs,
          onSuccess: (data) => {
            queryClient.invalidateQueries({
              queryKey: tasksPrRetrieveQueryKey({ path: { id: payload.taskId } }),
            })
            cbs?.onSuccess?.(data)
          },
        },
      )
    },
  }
}
