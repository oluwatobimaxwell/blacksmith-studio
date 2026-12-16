import { aiAgentsByRoleRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * Looks up the agent currently filling a given role (`em`, `tl`, `pm`,
 * `staff`, `senior_be`, …). Used by surfaces that need *the engineering
 * manager* or *the tech lead* without hard-coding the agent's name.
 *
 * Pass `projectId` when the surface cares about per-agent
 * `has_unread` / `latest_message` scoped to this project's DMs.
 */
export function useAgentByRole(role: string | undefined, projectId?: string) {
  return useApiQuery({
    ...aiAgentsByRoleRetrieveOptions({
      path: { role: role ?? '' },
      ...(projectId ? { query: { project_id: projectId } } : {}),
    }),
    enabled: !!role,
  })
}
