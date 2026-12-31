import { Path } from '@/router/paths'
import type { useBuildPath } from '@/shared/hooks/use-build-path'

type BuildPath = ReturnType<typeof useBuildPath>

/** Where the agent opens: the work studio. Every agent the backend names is the one agent, so the slug picks nothing. */
export function agentHref(p: BuildPath): string {
  return p.build(Path.ProjectStudio)
}

/** The project's people, in its settings. */
export function membersHref(p: BuildPath): string {
  return p.build(Path.ProjectSettingsMembers)
}
