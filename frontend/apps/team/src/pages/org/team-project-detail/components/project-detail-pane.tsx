import { Briefcase } from 'lucide-react'
import type { OrgWorkspaceProject } from '@blacksmith/api'
import { EmptyState, Page, Skeleton } from '@blacksmith/ui-kit'
import { ProjectAdminView } from '@blacksmith/common'
import { ProjectDanger } from './danger'
import { ProjectOverview } from './overview'
import { ProjectSprints } from './sprints'
import type { ProjectPanel } from '../hooks/use-project-rail'

interface Props {
  orgId: string
  projectId: string
  project: OrgWorkspaceProject | undefined
  panel: ProjectPanel
  isLoading: boolean
  isError: boolean
  /** Where the reader goes when the project itself is deleted. */
  onRemoved: () => void
}

/**
 * The open project, beside its panels.
 *
 * The kit's `Page` at its narrow width, like the member's. The rail
 * says whose project this is, so the page names the panel instead —
 * the numbers, the sprints, the feed, the roster, or the one place
 * things get retired.
 */
export function ProjectDetailPane({ orgId, projectId, project, panel, isLoading, isError, onRemoved }: Props) {
  if (isError && !project) {
    return (
      <Page size="sm">
        <EmptyState
          icon={<Briefcase size={20} />}
          title="Couldn't load this project"
          description="Refresh, or head back to Projects."
        />
      </Page>
    )
  }

  return (
    <Page
      size="sm"
      title={PANEL_TITLE[panel]}
      description={PANEL_DESCRIPTION[panel]}
      isLoading={isLoading && !project}
      loadingState={<Skeleton height="320px" borderRadius="lg" />}
    >
      {project && panel === 'overview' && <ProjectOverview orgId={orgId} projectId={projectId} />}
      {project && panel === 'sprints' && <ProjectSprints orgId={orgId} projectId={projectId} />}
      {project && panel === 'danger' && <ProjectDanger orgId={orgId} project={project} onRemoved={onRemoved} />}
      {project && (panel === 'activity' || panel === 'developers') && (
        <ProjectAdminView orgId={orgId} projectId={projectId} panel={panel} />
      )}
    </Page>
  )
}

const PANEL_TITLE: Record<ProjectPanel, string> = {
  overview: 'Overview',
  sprints: 'Sprints',
  activity: 'Activity',
  developers: 'Developers',
  danger: 'Retire this project',
}

const PANEL_DESCRIPTION: Record<ProjectPanel, string> = {
  overview: 'Who is on it, what the board holds, and how the sprint is going.',
  sprints: 'Every sprint this project has run, and what each of them landed.',
  activity: 'What the team has been shipping, a day at a time.',
  developers: 'Who is on this project, and when each of them last wrote an update.',
  danger: 'Archiving is reversible and keeps everything. Deleting is neither.',
}
