import type { GroupableEvent } from '../group-activity'

const BASE = Date.parse('2026-10-01T12:00:00Z')

/** An event `minutesAgo` before noon, by Ada unless told otherwise. */
export function activity(minutesAgo: number, action: string, extra: Partial<GroupableEvent> = {}): GroupableEvent {
  return {
    id: `${action}-${minutesAgo}-${extra.task_code ?? ''}`,
    action,
    created_at: new Date(BASE - minutesAgo * 60_000).toISOString(),
    actor: { id: 'ada', name: 'Ada Lovelace' },
    task_code: null,
    payload: {},
    ...extra,
  }
}
