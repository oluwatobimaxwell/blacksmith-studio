import { useCallback, useMemo, useState, type ReactElement } from 'react'
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '@blacksmith/ui-kit'
import { tasksListQueryKey, type Task, type TaskStatusEnum } from '@blacksmith/api'
import { useTransitionTask } from '@/api/hooks/tasks'
import { useDoneTransition } from '@/shared/hooks'
import { BOARD_LANE_IDS, laneFromStatus, type BoardLaneId } from '@/shared/utils/task-lanes'
import { reviewBlockedReason } from '../utils'

type LaneStatus = BoardLaneId

export interface SprintBoardDndResult {
  /** Cards grouped by lane, ordered by `order` (then `created_at`).
   *  Driven by the optimistic snapshot so the UI feels instant. */
  lanes: Record<LaneStatus, Task[]>
  /** The task being dragged, for the `DragOverlay`. `null` when idle. */
  activeTask: Task | null
  /** Stable identifier set for each lane's `SortableContext`. */
  laneItemIds: Record<LaneStatus, string[]>
  sensors: ReturnType<typeof useSensors>
  onDragStart: (event: DragStartEvent) => void
  onDragEnd: (event: DragEndEvent) => void
  onDragCancel: () => void
  /** JSX for the completion-note dialog. Mount once alongside the
   *  board — the hook owns the open state. */
  doneDialog: ReactElement
  /** Lanes nothing can be dropped into, with why: In review on a plan
   *  without code review. */
  blockedLanes: Partial<Record<LaneStatus, string>>
}

interface UseSprintBoardDndOptions {
  sprintId: string | undefined
  tasks: Task[]
}

/**
 * Drives the kanban board's drag-and-drop layer.
 *
 *  - Cross-lane drops call `tasksTransitionCreate` and persist the
 *    new status — optimistically mutate the cache, then let the
 *    mutation result + WS broadcast catch any drift.
 *  - Same-lane drops are no-ops: ordering is agent-driven, the
 *    apprentice can't reshuffle a lane manually.
 *  - Drops into the Done lane route through `useDoneTransition` so
 *    no-PR tasks open the completion-note dialog before the mutation
 *    fires. The optimistic move stays in place while the dialog is
 *    open; a cancel reverts, a submit sends the transition + note.
 *
 *  Blocked tasks are surfaced in the In progress lane (matches the
 *  design — they have a danger left-border but no separate column).
 */
export function useSprintBoardDnd({ sprintId, tasks }: UseSprintBoardDndOptions): SprintBoardDndResult {
  const queryClient = useQueryClient()
  const transition = useTransitionTask()
  const doneFlow = useDoneTransition()
  const toast = useToast()
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    // 6px activation distance so a click into the card detail panel
    // doesn't accidentally start a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const lanes = useMemo(() => groupIntoLanes(tasks), [tasks])
  const blockedLanes = useMemo<Partial<Record<LaneStatus, string>>>(() => {
    const reason = reviewBlockedReason(tasks)
    return reason ? { in_review: reason } : {}
  }, [tasks])
  const laneItemIds = useMemo(
    () =>
      Object.fromEntries(BOARD_LANE_IDS.map((lane) => [lane, lanes[lane].map((t) => t.id)])) as Record<
        LaneStatus,
        string[]
      >,
    [lanes],
  )

  const taskById = useMemo(() => {
    const m = new Map<string, Task>()
    tasks.forEach((t) => m.set(t.id, t))
    return m
  }, [tasks])

  const activeTask = activeId ? (taskById.get(activeId) ?? null) : null

  const onDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id))
  }, [])

  const onDragCancel = useCallback(() => setActiveId(null), [])

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveId(null)
      const { active, over } = event
      if (!over || !sprintId) return

      const movedId = String(active.id)
      const moved = taskById.get(movedId)
      if (!moved) return

      const fromLane = laneFromStatus(moved.status)
      const toLane = resolveTargetLane(over.id, over.data.current?.sortable)
      if (!toLane) return

      // Compute new neighbours in the target lane so we can place
      // the dropped card between them, not just at the end.
      const targetIds = laneItemIds[toLane].filter((id) => id !== movedId)
      const overId = String(over.id)
      const overIdx = over.id === toLane ? targetIds.length : Math.max(0, targetIds.indexOf(overId))
      const beforeId = targetIds[overIdx - 1]
      const afterId = targetIds[overIdx]
      const before = beforeId ? taskById.get(beforeId) : undefined
      const after = afterId ? taskById.get(afterId) : undefined
      const newOrder = computeOrder(before?.order, after?.order)

      // Same-lane reshuffles are agent-driven; ignore the drag.
      if (fromLane === toLane) return

      // A card can still land in a blocked lane by being dropped on a
      // card already in it; say why rather than move it there and back.
      const blocked = blockedLanes[toLane]
      if (blocked) {
        toast({ intent: 'warning', title: 'Not available on this plan', description: blocked })
        return
      }

      applyOptimisticMove(queryClient, sprintId, moved, toLane, newOrder)

      if (toLane === 'done') {
        // Route through the shared done flow so no-PR tasks pop the
        // completion-note dialog before the mutation fires. On cancel
        // we revert the optimistic move; on error we revert + toast.
        doneFlow.attempt(moved, {
          onError: (message) => {
            revertOptimisticMove(queryClient, sprintId, moved)
            toast({
              intent: 'danger',
              title: 'Could not mark done',
              description: message,
            })
          },
          onCancelled: () => {
            revertOptimisticMove(queryClient, sprintId, moved)
          },
        })
        return
      }

      transition.mutate(
        {
          taskId: movedId,
          status: laneStatus(toLane) as TaskStatusEnum,
        },
        {
          onError: (error) => {
            revertOptimisticMove(queryClient, sprintId, moved)
            toast({
              intent: 'danger',
              title: 'Could not update status',
              description: error.message,
            })
          },
        },
      )
    },
    [queryClient, sprintId, taskById, laneItemIds, transition, doneFlow, toast, blockedLanes],
  )

  return {
    lanes,
    activeTask,
    laneItemIds,
    sensors,
    onDragStart,
    onDragEnd,
    onDragCancel,
    doneDialog: doneFlow.dialog,
    blockedLanes,
  }
}

// ── helpers ─────────────────────────────────────────────────────────

function groupIntoLanes(tasks: Task[]): Record<LaneStatus, Task[]> {
  const lanes = Object.fromEntries(BOARD_LANE_IDS.map((lane) => [lane, [] as Task[]])) as Record<LaneStatus, Task[]>
  for (const t of tasks) {
    // Drafts and cancelled work never reach the board (the list
    // endpoint filters them into the set-aside drawer), so anything
    // without a lane is simply dropped.
    const lane = laneFromStatus(t.status)
    if (lane in lanes) lanes[lane].push(t)
  }
  for (const lane of BOARD_LANE_IDS) {
    lanes[lane].sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order
      return a.created_at.localeCompare(b.created_at)
    })
  }
  return lanes
}

/** Map the dnd-kit `over.id` back to a board lane. The id is either
 *  a lane string (when the card is dropped on the empty area below
 *  the list) or another task id (sortable). */
function resolveTargetLane(
  overId: string | number,
  sortableMeta?: { containerId?: string | number },
): LaneStatus | null {
  const direct = String(overId)
  if ((BOARD_LANE_IDS as readonly string[]).includes(direct)) {
    return direct as LaneStatus
  }
  const container = sortableMeta?.containerId
  if (container && (BOARD_LANE_IDS as readonly string[]).includes(String(container))) {
    return String(container) as LaneStatus
  }
  return null
}

function laneStatus(lane: LaneStatus): Task['status'] {
  return lane
}

/** Pick a sparse-int slot between two siblings. When the target
 *  edge has no neighbour we step away from the existing one. */
function computeOrder(before: number | undefined, after: number | undefined): number {
  if (before !== undefined && after !== undefined) {
    return Math.floor((before + after) / 2)
  }
  if (before !== undefined) return before + 1000
  if (after !== undefined) return Math.max(0, after - 1000)
  return 1000
}

interface TasksListPage {
  results?: Task[]
}

/** Every cached task list of this sprint, whatever else its query
 *  carried: the board loads with a page size, and a key without it
 *  matches nothing the board reads. */
function sprintLists(sprintId: string) {
  return {
    queryKey: tasksListQueryKey(),
    predicate: (query: { queryKey: readonly unknown[] }) =>
      (query.queryKey[0] as { query?: { sprint_id?: string } } | undefined)?.query?.sprint_id === sprintId,
  }
}

function replaceTask(
  queryClient: ReturnType<typeof useQueryClient>,
  sprintId: string,
  taskId: string,
  next: (task: Task) => Task,
) {
  queryClient.setQueriesData<TasksListPage>(sprintLists(sprintId), (prev) => {
    if (!prev || !prev.results) return prev
    return { ...prev, results: prev.results.map((t) => (t.id === taskId ? next(t) : t)) }
  })
}

/** Move the card in the cached lists so the drop shows at once. A
 *  refetch already on its way is called off first, or it lands after
 *  and puts the card back where it was. */
function applyOptimisticMove(
  queryClient: ReturnType<typeof useQueryClient>,
  sprintId: string,
  task: Task,
  toLane: LaneStatus,
  newOrder: number,
) {
  void queryClient.cancelQueries(sprintLists(sprintId))
  replaceTask(queryClient, sprintId, task.id, (t) => ({ ...t, status: toLane as Task['status'], order: newOrder }))
}

/** Restore the pre-drag task when the transition fails. */
function revertOptimisticMove(queryClient: ReturnType<typeof useQueryClient>, sprintId: string, task: Task) {
  replaceTask(queryClient, sprintId, task.id, () => task)
}
