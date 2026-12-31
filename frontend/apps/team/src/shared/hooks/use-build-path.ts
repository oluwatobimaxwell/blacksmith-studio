import { useCallback, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useShownProjectId } from '@blacksmith/common/hooks'
import { buildPath, type Path, type ProjectLike } from '@/router/paths'

export interface BuildPathApi {
  /**
   * Build a URL for `path`. Defaults to the current URL's
   * `workspaceId` / `projectId`. Pass a project to switch to a
   * different project's page; pass an extras dict to fill any
   * remaining `:params` (e.g. `sprintId`, `slug`).
   *
   *   const p = useBuildPath()
   *   p.build(Path.Sprints)                          // current w+p
   *   p.build(Path.SprintDetail, { sprintId })       // + extras
   *   p.build(Path.Project, otherProject)            // switch project
   *   p.build(Path.Projects)                         // workspace only
   */
  build(path: Path): string
  build(path: Path, extra: Record<string, string | undefined>): string
  build(path: Path, project: ProjectLike, extra?: Record<string, string | undefined>): string
}

/**
 * URL builder that inherits `workspaceId` from the current URL and
 * `projectId` from it or, where it names none, from the frame's project. The everyday helper inside components — pure
 * `buildPath` is still the primitive for utility modules, tests, and
 * anywhere a hook can't run.
 */
export function useBuildPath(): BuildPathApi {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  const projectId = useShownProjectId()

  const build = useCallback(
    (
      path: Path,
      arg?: ProjectLike | Record<string, string | undefined>,
      extra?: Record<string, string | undefined>,
    ): string => {
      const defaults: Record<string, string | undefined> = {}
      if (workspaceId) defaults.workspaceId = workspaceId
      if (projectId) defaults.projectId = projectId

      if (!arg) return buildPath(path, defaults)

      if (isProjectLike(arg)) {
        return buildPath(path, arg, extra)
      }

      return buildPath(path, { ...defaults, ...arg })
    },
    [workspaceId, projectId],
  )

  // Memoised, not a fresh literal each render: callers put `p` in
  // `useMemo` deps (the learning rail builds every row's href from it),
  // and a new identity every render made those memos recompute always.
  return useMemo(() => ({ build }) as BuildPathApi, [build])
}

function isProjectLike(value: unknown): value is ProjectLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'organization' in value &&
    typeof (value as ProjectLike).id === 'string'
  )
}
