/** Where a ticket's work stands right now. `queued`: asked for,
 *  waiting for a worker or for room on the node. `running`: a teammate is on it. */
export type RunState = 'queued' | 'running'

/** One teammate writing one ticket. `agentSlug`: the client holds the
 *  project's agents, so a teammate's name and face have one definition. */
export interface ActiveRun {
  runId: string
  taskId: string
  sprintId: string
  taskCode: string
  taskTitle: string
  agentSlug: string
  /** What the run is: `turn`, `pull_request` or `qa`. */
  kind: string
  state: RunState
  /** The ticket's owner: whose decision it is once the work waits on one. */
  ownerId: number | null
  ownerName: string
  /** What the container is doing, when there is one: a run reads
   *  `running` while its sandbox is still starting. */
  sandboxState: string
  /** The thread the run writes into, once it has opened one. */
  conversationId: string | null
  /** Unix seconds, when the run started, or was asked for. */
  since: number | null
}

export interface ActiveRunsSnapshot {
  projectId: string
  /** When the snapshot was true, so the page's copy and the socket's can be told apart. */
  at: string | null
  runs: ActiveRun[]
}

/** The snapshot as `apps/sprints/services/live/active_runs.py` builds it. */
export interface RawRunsSnapshot {
  project_id: string
  at?: string | null
  runs: RawRun[]
}

interface RawRun {
  run_id: string
  task_id: string
  sprint_id: string
  task_code?: string | null
  task_title?: string | null
  agent_slug?: string | null
  kind?: string | null
  state?: string | null
  owner_id?: number | null
  owner_name?: string | null
  sandbox_state?: string | null
  conversation_id?: string | null
  since?: number | null
}

/** The snapshot as the client reads it, from the endpoint or the socket. */
export function toActiveRuns(raw: RawRunsSnapshot | null | undefined): ActiveRunsSnapshot {
  return {
    projectId: raw?.project_id ?? '',
    at: raw?.at ?? null,
    runs: (raw?.runs ?? []).map((run) => ({
      runId: run.run_id,
      taskId: run.task_id,
      sprintId: run.sprint_id,
      taskCode: run.task_code ?? '',
      taskTitle: run.task_title ?? '',
      agentSlug: run.agent_slug ?? '',
      kind: run.kind ?? '',
      state: run.state === 'running' ? 'running' : 'queued',
      ownerId: run.owner_id ?? null,
      ownerName: run.owner_name ?? '',
      sandboxState: run.sandbox_state ?? '',
      conversationId: run.conversation_id ?? null,
      since: run.since ?? null,
    })),
  }
}
