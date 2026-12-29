import { useMemo } from 'react'
import { format } from 'date-fns'
import type { WorkProject } from '@blacksmith/api'
import { useAuth } from '@blacksmith/auth'
import { attentionByUrgency, type AttentionItem } from '@blacksmith/common/org/overview'
import { useOrgCapabilities, useWorkOverview } from '@/api/hooks/organizations'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCreateProject } from '@/shared/hooks/use-create-project'
import { greetingFor } from '@blacksmith/common/utils'
import { getFirstName } from '@/shared/utils'
import { useOrgContext } from '../../../components/org-context'
import { workHeadline, workNeeds, workTotals, type WorkHeadline, type WorkLinks, type WorkTotals } from '../utils'
import { useWorkspaceAttention } from './use-workspace-attention'

export interface WorkHome {
  /** "Wednesday, 25 November". */
  today: string
  greeting: string
  headline: WorkHeadline
  totals: WorkTotals
  /** What waits on someone, worst first: the work's and, for whoever runs it, the workspace's own. */
  needs: AttentionItem[]
  projects: WorkProject[]
  links: WorkLinks
  isLoading: boolean
  isError: boolean
  refetch: () => void
  /** Where starting a project begins, for someone who may; null otherwise. */
  newProjectHref: string | null
}

/** The workspace's home: its work and infrastructure, added up, what needs someone, and every project shown. */
export function useWorkHome(): WorkHome {
  const { workspaceId } = useOrgContext()
  const { user } = useAuth()
  const { data, isPending, isError, refetch } = useWorkOverview(workspaceId)
  const caps = useOrgCapabilities(workspaceId)
  const canManage = caps.can('can_manage_team_projects')
  const alerts = useWorkspaceAttention()
  const create = useCreateProject()
  const p = useBuildPath()
  const firstName = getFirstName(user?.displayName, user?.email)

  const links = useMemo<WorkLinks>(
    () => ({
      projects: p.build(Path.Projects),
      project: (projectId) => p.build(Path.Project, { projectId }),
      sprint: (projectId, sprintId) => p.build(Path.SprintDetail, { projectId, sprintId }),
      infrastructures: (projectId) => p.build(Path.ProjectInfrastructures, { projectId }),
    }),
    [p],
  )

  return useMemo(() => {
    const projects = data?.projects ?? []
    const totals = workTotals(projects)
    return {
      today: format(new Date(), 'EEEE, d MMMM'),
      greeting: greetingFor(firstName),
      headline: workHeadline(totals),
      totals,
      needs: attentionByUrgency([...workNeeds(projects, links, canManage), ...alerts]),
      projects,
      links,
      isLoading: isPending,
      isError,
      refetch: () => void refetch(),
      newProjectHref: create.canCreate ? create.setupPath : null,
    }
  }, [data, isPending, isError, refetch, firstName, links, canManage, alerts, create.canCreate, create.setupPath])
}
