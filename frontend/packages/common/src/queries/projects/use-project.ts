import { projectsRetrieveOptions, useApiQuery, type Project } from '@blacksmith/api'

/** Past the sidecar's own ceiling: no planning run is honestly alive this long after it was dispatched. */
const PLANNING_CEILING_MS = 30 * 60 * 1000

/** Retrieves a single project by id. Where a planning run is comes live from `useLivePlanning`. */
export function useProject(id: string | undefined) {
  return useApiQuery({
    ...projectsRetrieveOptions({ path: { id: id ?? '' } }),
    enabled: !!id,
  })
}

/**
 * Whether a planning run was dispatched and could still be running.
 *
 * The truth a fresh page loads before any message has reached it: a
 * board opened mid-run still has to show the banner. The bound is
 * the sidecar's own ceiling, past which no run is honestly alive; it
 * is not a guess at how long a run takes, which is what the old
 * ten-minute window was, and what flickered the banner off a healthy
 * eight-minute run.
 */
export function isPlanningInFlight(project: Project | undefined): boolean {
  if (!project?.planning_dispatched_at) return false
  const dispatched = new Date(project.planning_dispatched_at).getTime()
  if (Number.isNaN(dispatched)) return false
  return Date.now() - dispatched < PLANNING_CEILING_MS
}
