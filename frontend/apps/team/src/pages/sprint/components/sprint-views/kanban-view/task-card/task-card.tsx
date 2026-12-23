import { forwardRef, memo, type CSSProperties, type HTMLAttributes } from 'react'
import { Card, Flex, Text, useLayerStyle } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { TaskAssignees, TaskDomainTag } from '@/shared/components/task-list'
import { isTaskBlocked } from '@/shared/utils'
import { TaskCodeRow } from './task-code-row'
import { TaskFooterInfo } from './task-footer-info'

interface TaskCardProps {
  task: Task
  currentUserId: number | null
  onClick?: (task: Task) => void
  dragStyle?: CSSProperties
  dragHandleProps?: HTMLAttributes<HTMLDivElement>
  isDragging?: boolean
  isOverlay?: boolean
}

/**
 * One task on the sprint board: its title, then one grey line of its code, its kind of work and what it waits on, who
 * is on it at the end. Its lane already says where it stands.
 *
 * Whether it is yours, blocked, dragged or the overlay rides data attributes; the theme's `boardCard` draws them.
 *
 * Drag plumbing lives on the outer `<div>` — ui-kit's Card doesn't
 * forward refs, so we attach dnd-kit's hook one level out.
 */
export const TaskCard = memo(
  forwardRef<HTMLDivElement, TaskCardProps>(function TaskCard(
    { task, currentUserId, onClick, dragStyle, dragHandleProps, isDragging = false, isOverlay = false },
    ref,
  ) {
    const isYours = currentUserId !== null && task.assignee_user === currentUserId
    const isBlocked = isTaskBlocked(task)
    const cardStyle = useLayerStyle('boardCard')

    return (
      <div
        ref={ref}
        style={{
          ...dragStyle,
          marginBottom: '12px',
          minWidth: 0,
        }}
        {...dragHandleProps}
      >
        <Card
          variant="outline"
          size="sm"
          role={onClick ? 'button' : undefined}
          tabIndex={onClick ? 0 : undefined}
          onClick={onClick ? () => onClick(task) : undefined}
          cursor={isOverlay ? 'grabbing' : onClick ? 'grab' : 'default'}
          borderColor={isYours ? 'accent.subtle' : isBlocked ? 'danger' : 'border.subtle'}
          borderLeftWidth={isBlocked ? '3px' : '1px'}
          bg="surface.paper"
          data-yours={isYours || undefined}
          data-blocked={isBlocked || undefined}
          data-overlay={isOverlay || undefined}
          data-dragging={isDragging || undefined}
          sx={cardStyle}
          opacity={isDragging ? 0.35 : 1}
          transform={isOverlay ? 'rotate(2deg) scale(1.02)' : undefined}
          boxShadow={isOverlay ? 'lg' : 'sm'}
          transition={
            isOverlay
              ? 'none'
              : 'border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease'
          }
          _hover={
            isOverlay || isDragging
              ? undefined
              : {
                  borderColor: isYours ? 'accent' : 'border',
                  transform: 'translateY(-1px)',
                  boxShadow: 'md',
                }
          }
        >
          {/* `minW={0}` on every wrapper: a flex item will not shrink below its content otherwise, and a long line
           *  would paint over the next lane. */}
          <Flex direction="column" gap="6px" minW={0}>
            <Text as="span" fontSize="14px" fontWeight={500} color="ink" lineHeight="1.4" noOfLines={2}>
              {task.title}
            </Text>
            <Flex align="center" justify="space-between" gap="sm" minW={0}>
              <Flex align="center" columnGap="sm" rowGap="2px" wrap="wrap" minW={0}>
                <TaskCodeRow code={task.code} isYours={isYours} />
                <TaskDomainTag domain={task.domain} />
                <TaskFooterInfo task={task} isBlocked={isBlocked} />
              </Flex>
              <TaskAssignees task={task} />
            </Flex>
          </Flex>
        </Card>
      </div>
    )
  }),
)
