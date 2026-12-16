import { aiAgentsListOptions, useApiQuery } from '@blacksmith/api'

/**
 * Lists the full team — the eleven standing agents in registry order.
 * Used by the team strip on Project Overview and any agent-picker UI.
 *
 * Pass `projectId` when the consumer cares about per-agent
 * `has_unread` / `latest_message` scoped to a specific project (e.g.
 * the sidebar team rail). Omit it for workspace-wide views (agent
 * pickers, schedule-meeting dropdowns) — those don't render the
 * unread state.
 */
export function useAgents(projectId: string | undefined) {
  return useApiQuery(aiAgentsListOptions(projectId ? { query: { project_id: projectId } } : undefined))
}
