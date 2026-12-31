import { useNavigate } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useStudioHref } from '@/features/studio-panel'
import { useNewSprint } from '@/shared/components/new-sprint-button'
import { useCurrentProject } from '@/shared/hooks'

/** The first things a reader can do on a project with no sprint yet, each a step away. */
export function useProjectStart() {
  const navigate = useNavigate()
  const p = useBuildPath()
  const { projectId, project } = useCurrentProject()
  const sprint = useNewSprint(projectId)
  const studioHref = useStudioHref(projectId ?? '')
  const go = (path: Path) => () => navigate(p.build(path))
  return {
    canPlanSprints: Boolean(project?.can_manage_sprints),
    planSprint: sprint.start,
    isStarting: sprint.isStarting,
    openDocs: go(Path.ProjectDocs),
    openInfrastructures: go(Path.ProjectInfrastructures),
    openCode: () => navigate(studioHref),
    openTeam: go(Path.ProjectSettingsMembers),
  }
}
