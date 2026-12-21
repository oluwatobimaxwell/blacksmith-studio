import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import { MessageSquare } from 'lucide-react'
import { RecordRow, Text, Tooltip } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { TaskPreview } from '@blacksmith/common/task-runs'
import { useTaskDrag } from '@/features/studio-panel'
import { taskLine } from '@/shared/utils'
import { statusBesideLane } from '@/shared/utils/task-lanes'
import { TaskAssignees } from './task-assignees'

interface TaskListItemProps {
  task: Task
  /** Sets the task apart with an icon after its title, named on hover. */
  mark?: string
  onClick?: (task: Task) => void
}

/**
 * One task as a row of a page's list: where it stands, its title, and one grey line of its code, its kind of work, its
 * open pull request and when it last moved, who is on it at the end. The heading above already says the lane, so a
 * status only shows in words where it differs from it, as Walkthrough does under In review. It drags onto the studio
 * panel beside the page, to be worked there, and shows the task's preview while rested on.
 */
export const TaskListItem = memo(function TaskListItem({ task, mark, onClick }: TaskListItemProps) {
  const ownStatus = statusBesideLane(task.status)
  const drag = useTaskDrag(task)
  return (
    <TaskPreview task={task}>
      <Box>
        <RecordRow
          isOnPage
          onClick={onClick ? () => onClick(task) : undefined}
          onDragStart={drag}
          start={<TaskStatusIcon status={task.status} size={14} />}
          title={task.title}
          titleAfter={
            <>
              {ownStatus && (
                <Text as="span" fontSize="13px" color="ink.muted">
                  {ownStatus}
                </Text>
              )}
              {mark && (
                <Tooltip label={mark} placement="top" openDelay={200}>
                  <Box as="span" display="inline-flex" color="accent" aria-label={mark} role="img">
                    <MessageSquare size={13} strokeWidth={2} aria-hidden />
                  </Box>
                </Tooltip>
              )}
            </>
          }
          subtitle={taskLine(task)}
          end={
            <Box display={{ base: 'none', md: 'block' }}>
              <TaskAssignees task={task} />
            </Box>
          }
        />
      </Box>
    </TaskPreview>
  )
})
