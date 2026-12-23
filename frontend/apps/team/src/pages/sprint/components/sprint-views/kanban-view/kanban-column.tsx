import { memo } from 'react'
import type { ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Flex, Text, Tooltip, ringPulse, useLayerStyle, useTextStyle } from '@blacksmith/ui-kit'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import type { Task, TaskStatusEnum } from '@blacksmith/api'
import { LaneEmpty } from '@blacksmith/common/board'
import { SortableTaskCard } from './sortable-task-card'

interface KanbanColumnProps {
  /** Stable status id — used as both the droppable id and the
   *  SortableContext id, so dnd-kit can route the drop. A sprint lane or a Flow stage. */
  laneId: TaskStatusEnum
  /** Label shown next to the status icon. */
  label: string
  /** Pulse the icon — used by the active "In progress" column to
   *  signal where the live work is happening. */
  isPulsing?: boolean
  /** Plain-English definition of the lane, from `LANE_MEANINGS`, on the header as a tooltip, where someone who doesn't
   *  know the word is already looking. */
  meaning: string
  /** What the lane says while empty, from `LANE_EMPTY_LINES`. */
  emptyLine: string
  tasks: Task[]
  itemIds: string[]
  currentUserId: number | null
  onTaskClick?: (task: Task) => void
  /** In an empty lane in place of its own line: the kanban view passes a sprint-level empty state into the To-do
   *  column when the whole sprint has zero tasks. */
  emptyState?: ReactNode
  /** Why nothing can be dropped here: In review on a plan without code
   *  review. The lane dims and says so; its cards still show. */
  disabledReason?: string
  /** In place of the plain count: a Flow stage's count against its limit. */
  count?: ReactNode
}

export const KanbanColumn = memo(function KanbanColumn({
  laneId,
  label,
  isPulsing = false,
  meaning,
  emptyLine,
  tasks,
  itemIds,
  currentUserId,
  onTaskClick,
  emptyState,
  disabledReason,
  count,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: laneId, disabled: !!disabledReason })
  const laneStyle = useLayerStyle('boardLane')
  const countStyle = useLayerStyle('boardLaneCount')
  const labelStyle = useTextStyle('boardLaneLabel')

  return (
    <Flex
      ref={setNodeRef}
      direction="column"
      bg={isOver ? 'accent.soft' : 'surface.canvas'}
      border="1px solid"
      borderColor={isOver ? 'accent.subtle' : 'border.subtle'}
      borderRadius="md"
      px="sm"
      py="md"
      minH="440px"
      transition="background-color 0.12s ease, border-color 0.12s ease"
      flex={1}
      // Or the column reports its widest card as its own minimum.
      minW={0}
      data-over={isOver || undefined}
      data-disabled={disabledReason ? true : undefined}
      opacity={disabledReason ? 0.55 : 1}
      sx={laneStyle}
    >
      <Flex align="center" justify="space-between" pb="md">
        <Flex align="center" gap="sm">
          <Flex
            borderRadius="full"
            sx={
              isPulsing
                ? {
                    '@keyframes board-dot-pulse': {
                      '0%, 100%': {
                        boxShadow: ringPulse.startStrong,
                      },
                      '50%': {
                        boxShadow: ringPulse.spreadStrong,
                      },
                    },
                    animation: 'board-dot-pulse 2s infinite',
                  }
                : undefined
            }
          >
            <TaskStatusIcon status={laneId} />
          </Flex>
          {/* A dashed underline is the one affordance that reads as
           *  "there is an explanation here" without adding an icon
           *  to all five headers. */}
          <Tooltip label={meaning} placement="top" openDelay={200}>
            <Text
              as="span"
              fontSize="12px"
              fontWeight={600}
              color="ink"
              letterSpacing="-0.005em"
              cursor="help"
              borderBottom="1px dashed"
              borderColor="border"
              tabIndex={0}
              sx={labelStyle}
            >
              {label}
            </Text>
          </Tooltip>
          {disabledReason && (
            <Tooltip label={disabledReason} placement="top" openDelay={150} hasArrow>
              <Flex as="span" color="ink.faint" tabIndex={0} aria-label={disabledReason}>
                <Lock size={12} aria-hidden />
              </Flex>
            </Tooltip>
          )}
        </Flex>
        {count ?? (
          <Flex
            align="center"
            justify="center"
            px="xs"
            minW="24px"
            h="20px"
            borderRadius="xs"
            bg="surface.paper"
            border="1px solid"
            borderColor="border.subtle"
            sx={countStyle}
          >
            <Text as="span" fontSize="13px" color="ink.faint" sx={{ fontFeatureSettings: '"tnum"' }}>
              {tasks.length}
            </Text>
          </Flex>
        )}
      </Flex>

      <Flex direction="column" flex={1}>
        <SortableContext id={laneId} items={itemIds} strategy={verticalListSortingStrategy}>
          {tasks.length === 0 ? (
            isOver ? (
              <Flex
                align="center"
                justify="center"
                py="lg"
                color="ink.faint"
                fontSize="11.5px"
                fontStyle="italic"
                borderRadius="sm"
                border="1px dashed"
                borderColor="border.subtle"
                minH="80px"
              >
                Drop here
              </Flex>
            ) : (
              (emptyState ?? <LaneEmpty text={emptyLine} icon={<TaskStatusIcon status={laneId} size={18} />} />)
            )
          ) : (
            tasks.map((task) => (
              <SortableTaskCard key={task.id} task={task} currentUserId={currentUserId} onClick={onTaskClick} />
            ))
          )}
        </SortableContext>
      </Flex>
    </Flex>
  )
})
