import {
  aiCanvasAttachmentsCreateMutation,
  aiCanvasAttachmentsDestroyMutation,
  aiCanvasAttachmentsListOptions,
  aiCanvasAttachmentsListQueryKey,
  useApiMutation,
  useApiQuery,
} from '@blacksmith/api'

interface MutateCallbacks {
  onSuccess?: () => void
  onError?: (error: Error) => void
  onSettled?: () => void
}

export function canvasAttachmentsQueryKeyPrefix() {
  return aiCanvasAttachmentsListQueryKey()
}

export interface UseCanvasAttachmentsOptions {
  /** 1-based. Omit for the first page. */
  page?: number
  pageSize?: number
  /** Views filed against this sprint. */
  sprintId?: string
  /** Views filed against this task. */
  taskId?: string
  enabled?: boolean
}

/**
 * The views filed against one sprint or one task.
 *
 * Card fields only — title, summary, who filed it. The document itself
 * is fetched per view by `useMessageCanvas` when the reader opens one,
 * so a sprint carrying ten views costs one small request rather than
 * ten documents nobody has looked at yet.
 */
export function useCanvasAttachments({
  sprintId,
  taskId,
  enabled = true,
  page,
  pageSize,
}: UseCanvasAttachmentsOptions) {
  return useApiQuery({
    ...aiCanvasAttachmentsListOptions({
      query: {
        ...(sprintId ? { sprint_id: sprintId } : {}),
        ...(taskId ? { task_id: taskId } : {}),
        ...(page ? { page } : {}),
        ...(pageSize ? { page_size: pageSize } : {}),
      },
    }),
    enabled: enabled && !!(sprintId || taskId),
  })
}

export interface AttachCanvasPayload {
  canvasId: string
  sprintId?: string
  taskId?: string
}

export function useAttachCanvas() {
  const mutation = useApiMutation({
    ...aiCanvasAttachmentsCreateMutation(),
    invalidateKeys: [canvasAttachmentsQueryKeyPrefix()],
  })
  return {
    ...mutation,
    mutate: (payload: AttachCanvasPayload, callbacks?: MutateCallbacks) =>
      mutation.mutate(
        {
          body: {
            canvas_id: payload.canvasId,
            ...(payload.sprintId ? { sprint_id: payload.sprintId } : {}),
            ...(payload.taskId ? { task_id: payload.taskId } : {}),
          },
        },
        callbacks,
      ),
  }
}

export function useDetachCanvas() {
  const mutation = useApiMutation({
    ...aiCanvasAttachmentsDestroyMutation(),
    invalidateKeys: [canvasAttachmentsQueryKeyPrefix()],
  })
  return {
    ...mutation,
    mutate: (attachmentId: string, callbacks?: MutateCallbacks) =>
      mutation.mutate({ path: { id: attachmentId } }, callbacks),
  }
}
