import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'

/** Where the overview's facts open: the running sprint (its board shows each pull request's review), or the sprints
 *  while none runs, and Infrastructures for the environments. */
export function useHomeFactHrefs(sprintId?: string) {
  const p = useBuildPath()
  const sprint = sprintId ? p.build(Path.SprintDetail, { sprintId }) : p.build(Path.Sprints)
  return { sprint, pullRequests: sprint, environments: p.build(Path.ProjectInfrastructures) }
}
