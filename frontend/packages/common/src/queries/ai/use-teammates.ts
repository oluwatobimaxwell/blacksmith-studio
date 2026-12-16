import { aiTeammatesListOptions, useApiQuery, type Teammate } from '@blacksmith/api'

/**
 * The unified project team roster — AI agents and human members in one
 * flat list, each row tagged with `kind` ('agent' | 'human'). Scoped to
 * one project and disabled until a `projectId` is available.
 *
 * The agents are put first here. They are who an apprentice actually
 * works with, and the only rows with faces — a roster in the server's
 * order opened on a run of initials tiles. The sort is stable, so
 * inside each kind the server's order stands: registry order for the
 * agents, the caller then join order for the humans.
 *
 * Prefer this over `useAgents` on surfaces that should show the whole
 * team now that humans can be members; `useAgents` stays for agent-only
 * pickers (schedule-meeting, DM targets).
 */
export function useTeammates(projectId: string | undefined) {
  return useApiQuery({
    ...aiTeammatesListOptions({ query: { project_id: projectId ?? '' } }),
    enabled: Boolean(projectId),
    select: (teammates: Teammate[]) =>
      [...teammates].sort((a, b) => Number(a.kind === 'human') - Number(b.kind === 'human')),
  })
}
