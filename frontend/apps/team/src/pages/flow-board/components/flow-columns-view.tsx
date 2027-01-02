import { DndContext, DragOverlay } from '@dnd-kit/core'
import { Flex } from '@blacksmith/ui-kit'
import { LaneScroller } from '@blacksmith/common/board'
import { TASK_STATUS_META } from '@blacksmith/common/utils'
import type { Task } from '@blacksmith/api'
import { BOARD_LANE_MIN_WIDTH, BOARD_SETTLE, KanbanColumn, TaskCard } from '@/pages/sprint'
import { useFlowBoardDnd } from '../hooks/use-flow-board-dnd'
import { FLOW_EMPTY_LINES, type FlowColumn } from '../utils'
import { FlowStageLimit } from './flow-stage-limit'

interface FlowColumnsViewProps {
  projectId: string
  columns: FlowColumn[]
  tasks: Task[]
  currentUserId: number | null
  onTaskClick: (task: Task) => void
}

/** The board's columns, one per stage, each with its count against its limit, the cards dragged between them. On a
 *  phone one column fills the width and the track swipes. */
export function FlowColumnsView({ projectId, columns, tasks, currentUserId, onTaskClick }: FlowColumnsViewProps) {
  const dnd = useFlowBoardDnd(projectId, tasks)
  return (
    <DndContext
      sensors={dnd.sensors}
      onDragStart={dnd.onDragStart}
      onDragEnd={dnd.onDragEnd}
      onDragCancel={dnd.onDragCancel}
    >
      <LaneScroller laneLabels={columns.map(({ stage }) => TASK_STATUS_META[stage.stage].label)}>
        {columns.map(({ stage, tasks: shown, itemIds, isLive, waiting }) => (
          <Flex
            key={stage.stage}
            flex={{ base: '0 0 85vw', md: `1 0 ${BOARD_LANE_MIN_WIDTH}` }}
            minW={{ base: '85vw', md: BOARD_LANE_MIN_WIDTH }}
            sx={{ scrollSnapAlign: 'start' }}
          >
            <KanbanColumn
              laneId={stage.stage}
              label={TASK_STATUS_META[stage.stage].label}
              isPulsing={isLive}
              meaning={TASK_STATUS_META[stage.stage].meaning}
              emptyLine={FLOW_EMPTY_LINES[stage.stage] ?? ''}
              tasks={shown}
              itemIds={itemIds}
              currentUserId={currentUserId}
              onTaskClick={onTaskClick}
              count={
                stage.limit ? (
                  <FlowStageLimit count={stage.count} limit={stage.limit} isFull={stage.full} waiting={waiting} />
                ) : undefined
              }
            />
          </Flex>
        ))}
      </LaneScroller>
      <DragOverlay dropAnimation={BOARD_SETTLE}>
        {dnd.activeTask && <TaskCard task={dnd.activeTask} currentUserId={currentUserId} isOverlay />}
      </DragOverlay>
      {dnd.doneDialog}
    </DndContext>
  )
}
