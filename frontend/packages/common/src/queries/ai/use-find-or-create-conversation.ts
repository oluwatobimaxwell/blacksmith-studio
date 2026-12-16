import { useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useApiQuery, aiConversationsListQueryKey } from '@blacksmith/api'
import { aiConversationsGetOrCreateCreate, type ConversationKindEnum } from '@blacksmith/api/generated'

export interface FindOrCreateConversationConfig {
  kind: ConversationKindEnum
  projectId: string | undefined
  agentSlugs: string[]
  memberIds?: string[]
  /** What the thread is about, when it is about one piece of work.
   *  Two sprints give two conversations with the same teammate;
   *  neither gives the ordinary DM. */
  sprintId?: string
  taskId?: string
  /** A `hiring` thread is on the company's workspace instead of a project: about one of its jobs, or, with no job,
   *  about one being set up. */
  organizationId?: string
  jobId?: string
  enabled?: boolean
}

export interface FindOrCreateConversationResult {
  conversationId: string | null
  isBootstrapping: boolean
  error: string | null
}

/**
 * Resolves the conversation for a given identity (kind + project, or workspace and job + roster)
 * with a single POST to the backend's get-or-create endpoint. The
 * backend owns identity resolution per kind, so the FE never scans a
 * list of conversations to find a match.
 */
export function useFindOrCreateConversation(config: FindOrCreateConversationConfig): FindOrCreateConversationResult {
  const {
    kind,
    projectId,
    agentSlugs,
    memberIds = [],
    sprintId,
    taskId,
    organizationId,
    jobId,
    enabled = true,
  } = config
  const isOnWorkspace = !!organizationId

  const queryClient = useQueryClient()

  const isEnabled = enabled && (!!projectId || isOnWorkspace) && (agentSlugs.length > 0 || memberIds.length > 0)

  const agentKey = useMemo(() => [...agentSlugs].sort().join('|'), [agentSlugs])
  const memberKey = useMemo(() => [...memberIds].sort().join('|'), [memberIds])

  const query = useApiQuery({
    queryKey: [
      'findOrCreateConversation',
      // The scope is part of the key, not just the body: without it
      // two sprints share one cache entry and the second sprint page
      // opens the first sprint's thread.
      kind,
      projectId ?? '',
      agentKey,
      memberKey,
      sprintId ?? '',
      taskId ?? '',
      organizationId ?? '',
      jobId ?? '',
    ] as const,
    queryFn: async () => {
      if (!projectId && !isOnWorkspace) throw new Error('projectId or organizationId is required')
      const response = await aiConversationsGetOrCreateCreate({
        body: {
          kind,
          ...(projectId ? { project_id: projectId } : {}),
          ...(isOnWorkspace ? { organization_id: organizationId } : {}),
          ...(jobId ? { job_id: jobId } : {}),
          agent_slugs: agentSlugs,
          extra_user_ids: memberIds,
          ...(sprintId ? { sprint_id: sprintId } : {}),
          ...(taskId ? { task_id: taskId } : {}),
        },
        throwOnError: true,
      })
      if (response.response.status === 201) {
        queryClient.invalidateQueries({
          queryKey: aiConversationsListQueryKey(),
        })
      }
      return response.data.id
    },
    enabled: isEnabled,
    staleTime: Infinity,
    retry: false,
  })

  return {
    conversationId: query.data ?? null,
    isBootstrapping: isEnabled && query.isPending,
    error: query.errorMessage,
  }
}
