import { useMemo } from 'react'
import type { Sprint } from '@blacksmith/api'
import { useMe } from '@blacksmith/common/hooks'
import { useActiveSprint } from '@blacksmith/common/project-home'
import { useEnvironments, useProjectEnvironments } from '@blacksmith/common/queries/deployments'
import { useTeammates } from '@/api/hooks/ai'
import { useSecurityOverview } from '@/api/hooks/security'
import { useProjectDocs } from '@/api/hooks/project-docs'
import { useLiveActiveRuns, useLiveSprintsList, useLiveTasksList } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'

/** Everything the overview reads, fetched once for its sections: the project, its sprints and the running one's tasks,
 *  its environments in Infrastructures and each branch's, its docs, its people and teammates and what they are on, its open security findings, and who is reading. */
export function useOverviewData() {
  const { projectId, project } = useCurrentProject()
  const active = useActiveSprint(projectId ?? '')
  const sprintsQuery = useLiveSprintsList({ projectId })
  const tasksQuery = useLiveTasksList({ projectId, sprintId: active.sprint?.id })
  const environmentsQuery = useProjectEnvironments(projectId ?? '')
  const branchesQuery = useEnvironments(projectId)
  const docsQuery = useProjectDocs(projectId)
  const teammatesQuery = useTeammates(projectId)
  const { runs } = useLiveActiveRuns(projectId ?? '')
  const security = useSecurityOverview(projectId ?? '', true)
  const me = useMe()

  const sprints = useMemo<Sprint[]>(() => {
    const data = sprintsQuery.data as Sprint[] | { results?: Sprint[] } | undefined
    return (Array.isArray(data) ? data : data?.results) ?? []
  }, [sprintsQuery.data])

  return {
    projectId,
    project,
    sprint: active.sprint,
    sprints,
    tasks: active.sprint ? (tasksQuery.data?.results ?? []) : [],
    environments: environmentsQuery.data ?? [],
    isLoadingEnvironments: environmentsQuery.isLoading,
    /** Each branch's own record of where it deploys, for the feature environments beside their pull requests. */
    branchEnvironments: branchesQuery.data ?? [],
    docs: docsQuery.data?.results ?? [],
    teammates: teammatesQuery.data ?? [],
    runs,
    /** Its open security findings by severity, from the last scan. */
    threats: security.data?.open_by_severity,
    currentUserId: me.data?.id ?? null,
    isLoading:
      active.isLoading ||
      sprintsQuery.isLoading ||
      docsQuery.isLoading ||
      environmentsQuery.isLoading ||
      (Boolean(active.sprint) && tasksQuery.isLoading),
  }
}
