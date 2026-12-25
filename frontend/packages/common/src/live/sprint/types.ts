import type {
  FlowActionRun,
  FlowBoard,
  FlowDraftPartEnum,
  FlowMomentEnum,
  Sprint,
  TaskActivityEvent,
  TaskStatusEnum,
  TeamMemberPulse,
} from '@blacksmith/api'

/** The newest page of a feed, and how many there are, as the feed endpoints answer. */
export interface LiveFeed {
  count: number
  results: TaskActivityEvent[]
}

/** The `data` of an `EventType.Sprint` message on a project's channel. */
export type SprintLiveEvent =
  /** Every sprint on the project, after any of them or their tickets changed. */
  | { action: 'sprints'; project_id: string; at: string; sprints: Sprint[] }
  /** The sprint's team pulse. */
  | { action: 'pulse'; sprint_id: string; members: TeamMemberPulse[] }
  /** The newest page of the sprint's feed, and of the ticket's when the change had one. */
  | { action: 'activity'; sprint_id: string; task_id: string | null; sprint_feed: LiveFeed; task_feed: LiveFeed | null }
  /** A meeting on the project changed state: held, skipped, missed, booked again or cancelled. */
  | { action: 'meeting'; call_id: string; status: string }
  /** A Flow board's columns, limits and waits, after anything on it changed. */
  | { action: 'flow_board'; board: FlowBoard }
  /** A Flow stage started its actions for a ticket's move: every run, queued. */
  | {
      action: 'flow_step'
      task_id: string
      stage: TaskStatusEnum
      moment: FlowMomentEnum
      from_status: TaskStatusEnum
      to_status: TaskStatusEnum
      runs: FlowActionRun[]
    }
  /** One of those runs started or finished. An agent's links to its chat, where the agent's work streams. */
  | { action: 'flow_action'; task_id: string; run: FlowActionRun }
  /** The ticket's intent or spec was written or approved. */
  | { action: 'flow_draft'; task_id: string; part: FlowDraftPartEnum }

/** A Flow ticket's lifecycle on the channel: a stage's step as a ticket moves, or one of its actions' runs moving on. */
export type FlowLifecycleEvent = Extract<SprintLiveEvent, { action: 'flow_step' | 'flow_action' }>
