import type { TaskStatusEnum } from '@blacksmith/api'
import { TASK_STATUS_META } from '../../utils/task-meta'

function asRecord(payload: unknown): Record<string, unknown> | null {
  return payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null
}

/** From `TASK_STATUS_META`, the table the board and badges read, so a
 *  status is never spelled two ways. */
export function statusLabel(status: string): string {
  return TASK_STATUS_META[status as TaskStatusEnum]?.label ?? status
}

/** What separates an un-assignment from a pick-up on `task_assigned`. */
export function readCleared(payload: unknown): boolean {
  return Boolean(asRecord(payload)?.cleared)
}

export function readStatus(payload: unknown): string | null {
  const to = asRecord(payload)?.to
  return typeof to === 'string' ? to : null
}

/** The sprint a moved ticket went to, by name; older moves did not record it. */
export function readToSprintName(payload: unknown): string | null {
  const name = asRecord(payload)?.to_sprint_name
  return typeof name === 'string' && name ? name : null
}

/** "to Sprint 4", or "to another sprint" for a move that did not record where. */
export function toSprintPhrase(payload: unknown): string {
  return `to ${readToSprintName(payload) ?? 'another sprint'}`
}

/** A run that was stopped is recorded as finished with this state. */
export function isStoppedRun(payload: unknown): boolean {
  return asRecord(payload)?.state === 'cancelled'
}

/** A batch event carries `count`, and the tasks themselves. */
export function countOf(payload: unknown): number {
  const record = asRecord(payload)
  if (!record) return 0
  if (typeof record.count === 'number') return record.count
  return Array.isArray(record.tasks) ? record.tasks.length : 0
}
