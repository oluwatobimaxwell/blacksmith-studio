import type { TaskLink, TaskNeighbours } from '@blacksmith/api'
import { usePrefetchTasks } from '@/api/hooks/tasks'
import { useShortcuts } from '@blacksmith/common/shortcuts'
import { useTicketDrawer } from '@/shared/ticket-link'

/** Stepping from the open ticket to the ones either side of it on its board, by its arrows or ↑ and ↓, each read
 *  ahead so it shows whole at once. */
export function useTicketSteps(neighbours: TaskNeighbours | null) {
  const { step } = useTicketDrawer()
  const previous = neighbours?.previous ?? null
  const next = neighbours?.next ?? null
  usePrefetchTasks([previous?.id, next?.id])
  const to = (ticket: TaskLink | null) => (ticket ? () => step(ticket.id) : null)
  const toPrevious = to(previous)
  const toNext = to(next)
  useShortcuts([
    { combo: 'arrowup', onTrigger: () => toPrevious?.() },
    { combo: 'arrowdown', onTrigger: () => toNext?.() },
  ])
  return { previous, next, toPrevious, toNext }
}

export type TicketSteps = ReturnType<typeof useTicketSteps>
