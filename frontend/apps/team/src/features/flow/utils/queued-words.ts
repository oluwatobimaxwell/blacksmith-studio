import type { FlowQueued } from '@blacksmith/api'
import { TASK_STATUS_META } from '@blacksmith/common/utils'
import { ordinal } from './ordinal'

/** A ticket waiting in a stage's queue, as its card says it: "Waiting for Build · 2nd", or, blocked, once unblocked. */
export function queuedLabel(entry: FlowQueued): string {
  const stage = TASK_STATUS_META[entry.stage].label
  return entry.blocked ? `Waiting for ${stage} once unblocked` : `Waiting for ${stage} · ${ordinal(entry.place)}`
}

export function queuedTooltip(entry: FlowQueued): string {
  const stage = TASK_STATUS_META[entry.stage].label
  return entry.blocked
    ? `${stage} is full. It keeps its turn, and goes in once it is unblocked and there is room.`
    : `${stage} is full. It goes in on its own once a ticket there moves on.`
}
