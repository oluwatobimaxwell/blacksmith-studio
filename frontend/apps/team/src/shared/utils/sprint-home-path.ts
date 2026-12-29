import type { Sprint } from '@blacksmith/api'
import { Path } from '@/router/paths'
import type { BuildPathApi } from '@/shared/hooks/use-build-path'

/** Where a sprint opens: the Backlog page for the project's backlog, its own page for any other. */
export function sprintHomePath(p: BuildPathApi, sprint: Pick<Sprint, 'id' | 'is_backlog'>): string {
  return sprint.is_backlog ? p.build(Path.Backlog) : p.build(Path.SprintDetail, { sprintId: sprint.id })
}
