import { useMemo, useRef } from 'react'
import { Box } from '@chakra-ui/react'
import { DndContext, DragOverlay, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core'
import { useBoardPanelDrop } from '../../../hooks/use-board-panel-drop'
import { Flex } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { filterTasks, useBoardLanes, useSprintBoardDnd, type BoardFilter } from '../../../hooks'
import type { BoardLaneId } from '@/shared/utils/task-lanes'
import { BOARD_SETTLE, LANE_EMPTY_LINES, LANE_MEANINGS } from '../../../utils'
import { EmptySprintState } from './empty-sprint-state'
import { KanbanColumn } from './kanban-column'
import { TaskCard } from './task-card'
import { LaneScroller } from '@blacksmith/common/board'

interface KanbanViewProps {
  sprintId: string
  tasks: Task[]
  currentUserId: number | null
  isReadOnly: boolean
  activeFilter: BoardFilter
  onTaskClick?: (task: Task) => void
}

type LaneId = BoardLaneId

// Wide enough for a card's title to sit on two lines and its footer on
// one. Lanes grow past it to fill the row when there is room, and the
// track scrolls rather than shrinking them below it.
const LANE_MIN_WIDTH = '250px'

/**
 * Kanban view of the sprint: 5 droppable lanes with drag-and-drop,
 * optimistic order/status writes, and the `DragOverlay` ghost. A card
 * dragged out of the board onto the studio panel beside it is worked
 * there instead, staying in its lane (`useBoardPanelDrop`). Filter
 * is applied to the visible lanes only — DnD still operates on the
 * full task set so the order math has the right neighbours.
 */
export function KanbanView({ sprintId, tasks, currentUserId, isReadOnly, activeFilter, onTaskClick }: KanbanViewProps) {
  const { lanes, activeTask, sensors, onDragStart, onDragEnd, onDragCancel, doneDialog, blockedLanes } =
    useSprintBoardDnd({ sprintId, tasks })
  const boardLanes = useBoardLanes(lanes)
  const boardRef = useRef<HTMLDivElement>(null)
  const panelDrop = useBoardPanelDrop(boardRef, tasks)

  const visibleByLane = useMemo(
    () => applyKanbanFilter(lanes, activeFilter, currentUserId),
    [lanes, activeFilter, currentUserId],
  )
  const visibleIdsByLane = useMemo(
    () =>
      Object.fromEntries(Object.entries(visibleByLane).map(([lane, list]) => [lane, list.map((t) => t.id)])) as Record<
        BoardLaneId,
        string[]
      >,
    [visibleByLane],
  )
  const isSprintEmpty = tasks.length === 0

  const handleDragStart = (event: DragStartEvent) => {
    if (isReadOnly) return
    onDragStart(event)
  }
  const handleDragEnd = (event: DragEndEvent) => {
    if (isReadOnly || panelDrop.end(event)) {
      onDragCancel()
      return
    }
    onDragEnd(event)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={panelDrop.collisionDetection}
      autoScroll={!panelDrop.isOutside}
      onDragStart={handleDragStart}
      onDragMove={panelDrop.move}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        panelDrop.cancel()
        onDragCancel()
      }}
    >
      {/* A horizontal scroll-snap track at every width — swipe one
       *  near-full-width lane at a time on mobile. From md up the
       *  lanes share the row but never squeeze below `LANE_MIN_WIDTH`;
       *  past that the row scrolls rather than shrinking five columns
       *  into unreadable slivers. `LaneScroller` owns the track and
       *  the buttons that step through it. */}
      <Box ref={boardRef}>
        <LaneScroller laneLabels={boardLanes.map((lane) => lane.label)}>
          {boardLanes.map((lane) => (
            <Flex
              key={lane.id}
              flex={{ base: '0 0 85vw', md: `1 0 ${LANE_MIN_WIDTH}` }}
              minW={{ base: '85vw', md: LANE_MIN_WIDTH }}
              sx={{ scrollSnapAlign: 'start' }}
            >
              <KanbanColumn
                laneId={lane.id}
                label={lane.label}
                isPulsing={lane.isPulsing}
                meaning={LANE_MEANINGS[lane.id]}
                emptyLine={LANE_EMPTY_LINES[lane.id]}
                tasks={visibleByLane[lane.id]}
                itemIds={visibleIdsByLane[lane.id]}
                currentUserId={currentUserId}
                onTaskClick={onTaskClick}
                disabledReason={blockedLanes[lane.id]}
                emptyState={isSprintEmpty && lane.id === 'todo' ? <EmptySprintState /> : undefined}
              />
            </Flex>
          ))}
        </LaneScroller>
      </Box>

      {/* Let go on the panel, the card goes into it rather than flying back to its lane. */}
      <DragOverlay dropAnimation={panelDrop.isOverPanel ? null : BOARD_SETTLE}>
        {activeTask && <TaskCard task={activeTask} currentUserId={currentUserId} isOverlay />}
      </DragOverlay>
      {doneDialog}
    </DndContext>
  )
}

type LaneSnapshot = Record<LaneId, Task[]>

/** Pre-filter the lane snapshot for rendering. Mirrors `filterTasks`
 *  but preserves the lane grouping the kanban needs. */
function applyKanbanFilter(lanes: LaneSnapshot, filter: BoardFilter, currentUserId: number | null): LaneSnapshot {
  if (filter === 'all') return lanes
  const kept = new Set(filterTasks(Object.values(lanes).flat(), filter, currentUserId).map((t) => t.id))
  return Object.fromEntries(
    Object.entries(lanes).map(([lane, list]) => [lane, list.filter((t) => kept.has(t.id))]),
  ) as LaneSnapshot
}
