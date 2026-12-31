import type { Sprint } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { StudioBarContent } from '@/shared/components/studio-frame'

/** Where a sprint's page sits, in the studio's bar: "Work / Sprint 7", Work going back to every sprint. */
export function SprintBarTrail({ sprint }: { sprint: Sprint }) {
  const p = useBuildPath()
  return <StudioBarContent title={`Sprint ${sprint.number}`} trail={[{ label: 'Work', to: p.build(Path.Sprints) }]} />
}
