import type { TaskRun } from '@blacksmith/api'
import type { TurnItem } from './timeline-types'
import { turnStateOf } from './turn-state'

/** A run's turn opening at `position` in the conversation, with nothing in it yet. */
export function newTurn(run: TaskRun, position: number, at?: string | null): TurnItem {
  return {
    type: 'turn',
    id: `turn:${run.id}:${position}`,
    sourceId: run.id,
    ...turnStateOf(run),
    at: at || run.started_at || run.created_at,
    blocks: [],
    stagePart: run.stage_part,
    isLatest: true,
  }
}
