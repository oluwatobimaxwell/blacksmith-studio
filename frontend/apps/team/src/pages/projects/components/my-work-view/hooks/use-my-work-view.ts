import { useMemo } from 'react'
import { useAuth } from '@blacksmith/auth'
import { useCurrentWorkspace } from '@/shared/hooks'
import { getFirstName } from '@/shared/utils'
import type { Project } from '../../../types'
import { useProjects } from '../../../hooks/use-projects'
import { classifyMemberships } from '../../../utils'

export interface MyWorkJoinData {
  workspaceName: string | null
  firstName: string | null
  projects: Project[]
}

export interface MyWorkView {
  errorMessage: string | null
  isEmptyState: boolean
  isJoinState: boolean
  join: MyWorkJoinData
}

/**
 * Which head the workspace's overview opens on. Empty when the caller has no project here and the workspace has no
 * work to show; join when they were added to project(s) but finished the join ceremony on none AND have no other
 * workable project: they can't work anywhere until they walk it, so the page points them at it.
 */
export function useMyWorkView(hasWork: boolean): MyWorkView {
  const { user } = useAuth()
  const { workspaceId, workspace } = useCurrentWorkspace()
  const { projects, isLoading, isEmpty, errorMessage } = useProjects(workspaceId ?? '')
  const firstName = getFirstName(user?.displayName, user?.email)
  const { joinable, hasWorkable } = useMemo(() => classifyMemberships(projects), [projects])

  return {
    errorMessage,
    isEmptyState: !isLoading && isEmpty && !errorMessage && !hasWork,
    isJoinState: !isLoading && !errorMessage && joinable.length > 0 && !hasWorkable,
    join: { workspaceName: workspace?.name ?? null, firstName, projects: joinable },
  }
}
