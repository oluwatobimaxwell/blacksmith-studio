import { useQueryClient } from '@tanstack/react-query'
import {
  commentsCreateMutation,
  commentsDestroyMutation,
  commentsListQueryKey,
  commentsPartialUpdateMutation,
  useApiMutation,
  type Actor,
  type Comment,
  type PaginatedCommentList,
  type PostCommentResponse,
  type UserBrief,
} from '@blacksmith/api'
import { useMe } from '../../hooks/use-me'
import { commentsQueryKey } from './use-comments'

interface Callbacks<T> {
  onSuccess?: (data: T) => void
  onError?: (error: Error) => void
  onSettled?: () => void
}

interface SubjectArgs {
  subjectType: string
  subjectId: string | undefined
}

export function usePostComment({ subjectType, subjectId }: SubjectArgs) {
  const queryClient = useQueryClient()
  const me = useMe()

  const listKey = subjectId
    ? commentsListQueryKey({
        path: { subject_type: subjectType, subject_id: subjectId },
      })
    : undefined

  const mutation = useApiMutation({
    ...commentsCreateMutation(),
    // Path-only key so react-query's partial match applies to every
    // ordering variant on this subject.
    invalidateKeys: listKey ? [listKey] : [],
    onMutate: (variables) => {
      if (!listKey || !me.data || !subjectId) return
      const body = variables.body?.body ?? ''
      const optimistic = buildOptimisticComment({
        body,
        subjectType,
        subjectId,
        me: me.data,
      })
      queryClient.setQueriesData<PaginatedCommentList>({ queryKey: listKey }, (old) => {
        if (!old) return old
        return {
          ...old,
          count: (old.count ?? 0) + 1,
          results: [optimistic, ...(old.results ?? [])],
        }
      })
    },
    onError: () => {
      if (!listKey) return
      queryClient.invalidateQueries({ queryKey: listKey })
    },
  })

  return {
    isPending: mutation.isPending,
    mutate(payload: { body: string; targetAgentSlug?: string }, cbs?: Callbacks<PostCommentResponse>) {
      if (!subjectId) {
        cbs?.onError?.(new Error('No subject id'))
        return
      }
      mutation.mutate(
        {
          path: { subject_type: subjectType, subject_id: subjectId },
          body: {
            body: payload.body,
            ...(payload.targetAgentSlug ? { target_agent_slug: payload.targetAgentSlug } : {}),
          },
        },
        {
          onSuccess: cbs?.onSuccess,
          onError: cbs?.onError,
          onSettled: cbs?.onSettled,
        },
      )
    },
  }
}

export function useUpdateComment({ subjectType, subjectId }: SubjectArgs) {
  const mutation = useApiMutation({
    ...commentsPartialUpdateMutation(),
    invalidateKeys: subjectId ? [commentsQueryKey(subjectType, subjectId)] : [],
  })

  return {
    isPending: mutation.isPending,
    mutate(payload: { commentId: string; body: string }, cbs?: Callbacks<Comment>) {
      if (!subjectId) return
      mutation.mutate(
        {
          path: {
            subject_type: subjectType,
            subject_id: subjectId,
            id: payload.commentId,
          },
          body: { body: payload.body },
        },
        {
          onSuccess: (data) => cbs?.onSuccess?.(data),
          onError: cbs?.onError,
          onSettled: cbs?.onSettled,
        },
      )
    },
  }
}

export function useDeleteComment({ subjectType, subjectId }: SubjectArgs) {
  const mutation = useApiMutation({
    ...commentsDestroyMutation(),
    invalidateKeys: subjectId ? [commentsQueryKey(subjectType, subjectId)] : [],
  })

  return {
    isPending: mutation.isPending,
    mutate(payload: { commentId: string }, cbs?: Callbacks<void>) {
      if (!subjectId) return
      mutation.mutate(
        {
          path: {
            subject_type: subjectType,
            subject_id: subjectId,
            id: payload.commentId,
          },
        },
        {
          onSuccess: () => cbs?.onSuccess?.(),
          onError: cbs?.onError,
          onSettled: cbs?.onSettled,
        },
      )
    },
  }
}

interface OptimisticArgs {
  body: string
  subjectType: string
  subjectId: string
  me: {
    id?: number
    email?: string
    first_name?: string | null
    last_name?: string | null
  }
}

function buildOptimisticComment({ body, subjectType, subjectId, me }: OptimisticArgs): Comment {
  const name = joinName(me.first_name, me.last_name) || me.email || ''
  const initials = initialsFor(name)
  const author: Actor = {
    id: String(me.id ?? ''),
    kind: 'user',
    name,
    initials,
    avatar_url: '',
    email: me.email ?? '',
    role: '',
  }
  const authorUser: UserBrief = {
    id: me.id as unknown as number,
    name,
    initials,
    avatar_url: '',
  }
  const nowIso = new Date().toISOString()
  return {
    id: `pending-${subjectId}-${nowIso}`,
    subject_type: subjectType,
    subject_id: subjectId,
    author_user: authorUser,
    author_agent_slug: '',
    author,
    body,
    is_deleted: false,
    deleted_at: null,
    edited_at: null,
    created_at: nowIso,
    updated_at: nowIso,
  } as unknown as Comment
}

function joinName(first?: string | null, last?: string | null): string {
  return [first, last]
    .filter((p) => (p ?? '').trim().length > 0)
    .join(' ')
    .trim()
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  return parts.map((p) => p.charAt(0).toUpperCase()).join('') || '?'
}
