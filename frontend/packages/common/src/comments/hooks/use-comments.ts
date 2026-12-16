import { commentsListOptions, commentsListQueryKey, useApiQuery } from '@blacksmith/api'

export type CommentsOrdering = '-created_at' | 'created_at'

export interface UseCommentsArgs {
  subjectType: string
  subjectId: string | undefined
  ordering?: CommentsOrdering
  enabled?: boolean
  /** 1-based. Omit for the first page. */
  page?: number
  pageSize?: number
}

export function commentsQueryKey(subjectType: string, subjectId: string) {
  return commentsListQueryKey({
    path: { subject_type: subjectType, subject_id: subjectId },
  })
}

/** One page of a thread. `count` on the envelope is the whole
 *  thread, which is what the tab's badge reads. */
export function useComments({ subjectType, subjectId, ordering, enabled = true, page, pageSize }: UseCommentsArgs) {
  return useApiQuery({
    ...commentsListOptions({
      path: {
        subject_type: subjectType,
        subject_id: subjectId ?? '',
      },
      query: {
        ...(ordering ? { ordering: [ordering] } : {}),
        ...(page ? { page } : {}),
        ...(pageSize ? { page_size: pageSize } : {}),
      },
    }),
    enabled: enabled && !!subjectId,
  })
}
