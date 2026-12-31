import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { OverlayRouteState } from '@blacksmith/common/hooks'
import type { Project } from '@blacksmith/api'
import type { SwitcherItem } from '@blacksmith/ui-kit'
import { useWorkOverview } from '@/api/hooks/organizations'
import { useProjects } from '@/api/hooks/projects'
import { useGithubStatus } from '@/api/hooks/github'
import { buildPath, Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject, useCurrentWorkspace } from '@/shared/hooks'
import { useCreateProject } from '@/shared/hooks/use-create-project'
import { projectDots } from '@/shared/utils/project-dot'
import { recentProjects } from '@/shared/utils/recent-projects'
import { toSwitcherItem } from './project-item'

export type RepoStatusTone = 'connected' | 'attention' | 'missing'

export interface RepoStatusMeta {
  tone: RepoStatusTone
  /** Short status headline for the hover popup. */
  label: string
  /** One-line explanation of the status. */
  description: string
  /** Semantic color token for the ring/dot. */
  color: string
  /** Semantic soft-fill token behind the icon. */
  soft: string
}

const META: Record<RepoStatusTone, Omit<RepoStatusMeta, 'description'>> = {
  connected: { tone: 'connected', label: 'Connected', color: 'success', soft: 'success.soft' },
  attention: { tone: 'attention', label: 'Needs attention', color: 'warning', soft: 'warning.soft' },
  missing: { tone: 'missing', label: 'No repository linked', color: 'danger', soft: 'danger.soft' },
}

/**
 * Everything the project switcher needs: the OTHER active projects in
 * the current workspace (the current one lives in the popover header,
 * so it's filtered out of the switch list), most recently worked on
 * first with a dot for how each stands, as the sidebar lists them, where "Project settings"
 * points, and the connected repo's GitHub status resolved into a tone +
 * copy for the header badge. Reuses the same `useGithubStatus` query the
 * top-strip banner reads, so it adds no extra request.
 */
/** Past this many projects to switch to, the list can be searched. */
const SEARCHABLE_FROM = 7

export function useProjectBrand(currentProject: Project | undefined, switchTo: Path = Path.Project) {
  const navigate = useNavigate()
  const location = useLocation()
  const p = useBuildPath()
  const { workspaceId } = useCurrentWorkspace()
  const create = useCreateProject()
  const projectsQuery = useProjects('active', { workspaceId: workspaceId || undefined })
  const { projectId, project } = useCurrentProject()
  const status = useGithubStatus(projectId, { project })
  const work = useWorkOverview(workspaceId)

  const others = useMemo<Project[]>(() => {
    return (projectsQuery.data?.results ?? []).filter((pr) => pr.id !== currentProject?.id)
  }, [projectsQuery.data, currentProject?.id])

  const items = useMemo<SwitcherItem[]>(() => {
    const rows = work.data?.projects ?? []
    const dotOf = projectDots(rows)
    return recentProjects(others, rows).map((pr) => toSwitcherItem(pr, dotOf(pr.id)))
  }, [others, work.data])

  // The settings open as a modal over the page the menu was opened on, so closing it comes back there.
  const settingsLinkState: OverlayRouteState = { backgroundLocation: location }
  const repoFullName = status.repo.fullName || project?.repo_full_name || ''
  const repoUrl = repoFullName ? `https://github.com/${repoFullName}` : null

  return {
    items,
    isLoading: projectsQuery.isLoading,
    isSearchable: items.length >= SEARCHABLE_FROM,
    selectProject: (item: SwitcherItem) => {
      const next = others.find((pr) => pr.id === item.id)
      if (next) navigate(buildPath(switchTo, next))
    },
    settingsPath: p.build(Path.ProjectSettings),
    settingsLinkState,
    githubSettingsPath: p.build(Path.ProjectSettingsGithub),
    repoUrl,
    repoFullName,
    status: resolveMeta(status.isConnected, status.hasRepo, status.reason),
    canCreateProject: Boolean(workspaceId && create.canCreate),
    createProject: () => {
      if (create.setupPath) navigate(create.setupPath)
    },
  }
}

function resolveMeta(isConnected: boolean, hasRepo: boolean, reason: string): RepoStatusMeta {
  if (isConnected) {
    return { ...META.connected, description: 'Repo linked and the reviewer app is live.' }
  }
  if (!hasRepo || reason === 'repo_missing') {
    return { ...META.missing, description: 'Link a repo to wire up verification and PR review.' }
  }
  return {
    ...META.attention,
    description:
      reason === 'oauth_missing'
        ? 'Reconnect your GitHub account to bring the integration online.'
        : "The reviewer app isn't installed on this repo yet.",
  }
}
