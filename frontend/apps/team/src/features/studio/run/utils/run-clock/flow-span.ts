import { LIVE_RUN_STATES } from '../../../conversation/utils/live-run-states'
import type { TaskRun } from '@blacksmith/api'

export interface FlowSpan {
  /** When this stretch of work began, or null before any. */
  startedAt: string | null
  /** When it finished, or null while it is still going. */
  endedAt: string | null
  isLive: boolean
}

/** One run follows another in seconds when it was asked for while the last ran; a longer gap was a pause. */
const HANDOVER_SECONDS = 120

const seconds = (iso: string) => Date.parse(iso) / 1000

/** Whether `next` was handed on from `previous` rather than asked for after a pause. */
function followsOn(previous: TaskRun, next: TaskRun): boolean {
  if (!previous.ended_at) return true
  return seconds(next.created_at) - seconds(previous.ended_at) <= HANDOVER_SECONDS
}

/**
 * The current stretch of work: the runs that followed one another without
 * a pause, back from the latest. A pause in the chat ends a stretch, so the
 * clock counts the agents' working time rather than the hours the ticket sat
 * waiting.
 */
export function flowSpan(runs: readonly TaskRun[]): FlowSpan {
  if (runs.length === 0) return { startedAt: null, endedAt: null, isLive: false }
  let start = runs.length - 1
  while (start > 0 && followsOn(runs[start - 1]!, runs[start]!)) start -= 1
  const stretch = runs.slice(start)
  const first = stretch[0]!
  const last = stretch[stretch.length - 1]!

  const isLive = stretch.some((run) => LIVE_RUN_STATES.includes(run.state))
  return {
    startedAt: first.started_at ?? first.created_at,
    endedAt: isLive ? null : (last.ended_at ?? null),
    isLive,
  }
}
