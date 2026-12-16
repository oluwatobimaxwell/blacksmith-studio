import { forwardRef, memo, type CSSProperties, type HTMLAttributes } from 'react'
import { Box } from '@chakra-ui/react'
import { Card, DescriptionList, Flex, useLayerStyle } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { TaskAssignees, TaskDomainTag } from '@/shared/components/task-list'
import { TaskCardHeading } from './task-card-heading'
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
 * One task on the sprint board: its status and title over a grip, then its ticket (code and area) and its owner as
 * labelled fields, the owner's line carrying what the ticket waits on.
 *
 * Visual variants drive off the data:
 *   - `is-yours`     — accent border.
 *   - `is-blocked`   — danger left-border + Blocked footer chip.
 *   - PR state       — merged, unmerged-while-done, or a plain PR
 *                      marker. Owned by `PrChip`.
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
    const isBlocked = task.status === 'blocked'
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
          {/* `minW={0}` on every wrapper down to the footer. A flex item
           *  defaults to `min-width: auto` and so refuses to shrink
           *  below its content: a long assignee name set a floor that
           *  propagated up to the lane, and the overflow painted over
           *  the next column. */}
          <Flex direction="column" gap="md" minW={0}>
            <TaskCardHeading task={task} />
            <DescriptionList
              direction="vertical"
              size="sm"
              items={[
                {
                  label: 'Ticket',
                  value: (
                    <Flex align="center" gap="sm" minW={0}>
                      <TaskCodeRow code={task.code} isYours={isYours} />
                      <TaskDomainTag domain={task.domain} size="md" />
                    </Flex>
                  ),
                },
                {
                  label: 'Owner',
                  value: (
                    // In a narrow lane the chips drop to their own line rather than squeezing the name down.
                    <Flex align="center" justify="space-between" wrap="wrap" columnGap="sm" rowGap="xs" minW={0}>
                      <Box minW={0} overflow="hidden">
                        <TaskAssignees task={task} isYours={isYours} variant="field" />
                      </Box>
                      <TaskFooterInfo task={task} isBlocked={isBlocked} />
                    </Flex>
                  ),
                },
              ]}
            />
          </Flex>
        </Card>
      </div>
    )
  }),
)
