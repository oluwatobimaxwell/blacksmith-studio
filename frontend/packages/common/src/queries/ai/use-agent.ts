import { aiAgentsRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * Retrieves a single agent by slug. Used by profile pop-overs and any
 * surface that addresses one agent at a time.
 *
 * Pass `projectId` when the surface cares about per-agent
 * `has_unread` / `latest_message` scoped to this project's DMs
 * (e.g. the teammate page on a project). Omit for workspace-wide
 * agent profiles.
 */
export function useAgent(slug: string | undefined, projectId?: string) {
  return useApiQuery({
    ...aiAgentsRetrieveOptions({
      path: { slug: slug ?? '' },
      ...(projectId ? { query: { project_id: projectId } } : {}),
    }),
    enabled: !!slug,
  })
}
