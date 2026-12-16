import { Activity, CalendarRange, LayoutDashboard, Trash2, Users } from 'lucide-react'
import type { OrgWorkspaceProject } from '@blacksmith/api'
import { useProjectAdmin } from '@blacksmith/common'
import { useStateParams } from '@blacksmith/common/hooks'
import { useProjectSprints } from '@/api/hooks/organizations'
import type { SettingsRailEntry, SettingsRailProps } from '@blacksmith/ui-kit'
import { ProjectRailHeader } from '../components/project-rail-header'

/** Which panel the pane is showing. `overview` is this surface's own;
 *  the other two are the shared admin view's. */
export type ProjectPanel = 'overview' | 'sprints' | 'activity' | 'developers' | 'danger'

export interface ProjectRail {
  rail: SettingsRailProps
  panel: ProjectPanel
}

const PANELS: ProjectPanel[] = ['overview', 'sprints', 'activity', 'developers', 'danger']

/**
 * The project's panels, as the rail beside them.
 *
 * Overview leads, because the first question about a project is
 * whether the work is moving. Then the
 * sprints, then the feed and the roster — "what has it planned",
 * "what happened", "who".
 *
 * Retiring the project sits at the foot under its own heading —
 * archiving and deleting are decisions rather than navigation, and
 * a sprint's own are on the sprint, where somebody has just read
 * what it holds.
 *
 * The pick lives in the URL, so a reload comes back to it and a link
 * can point at a panel.
 */
export function useProjectRail(
  orgId: string,
  projectId: string,
  project: OrgWorkspaceProject | undefined,
): ProjectRail {
  const [params, setParams] = useStateParams({ view: '' })
  // The counts the entries carry. Each panel makes the same read
  // when it opens; React Query serves both from one.
  const admin = useProjectAdmin(orgId, projectId)
  // One row deep: the panel wants the total, not the sprints.
  const sprints = useProjectSprints(orgId, projectId, { pageSize: 1 })

  const picked = PANELS.find((panel) => panel === params.view)
  const panel: ProjectPanel = picked ?? 'overview'

  const entries: SettingsRailEntry[] = [
    {
      slug: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      group: 'Project',
      onClick: () => setParams({ view: 'overview' }),
      isActive: panel === 'overview',
    },
    {
      slug: 'sprints',
      label: `Sprints · ${sprints.total}`,
      icon: CalendarRange,
      group: 'Project',
      onClick: () => setParams({ view: 'sprints' }),
      isActive: panel === 'sprints',
    },
    {
      slug: 'activity',
      label: `Activity · ${admin.activity.length}`,
      icon: Activity,
      group: 'Project',
      onClick: () => setParams({ view: 'activity' }),
      isActive: panel === 'activity',
    },
    {
      slug: 'developers',
      label: `Developers · ${admin.roster.length}`,
      icon: Users,
      group: 'Project',
      onClick: () => setParams({ view: 'developers' }),
      isActive: panel === 'developers',
    },
  ]

  entries.push({
    slug: 'danger',
    label: 'Retire this project',
    icon: Trash2,
    danger: true,
    onClick: () => setParams({ view: 'danger' }),
    isActive: panel === 'danger',
  })

  return {
    rail: {
      entries,
      configurationLabel: 'Project',
      dangerLabel: 'Danger zone',
      showSearch: false,
      // Whose project this is, above the panels — the pane's own
      // heading says which panel, not which project.
      header: <ProjectRailHeader project={project} />,
    },
    panel,
  }
}
