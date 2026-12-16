import { HStack } from '@chakra-ui/react'
import { Avatar, Badge, RecordRow } from '@blacksmith/ui-kit'
import { TaskHoverPreview, TaskMark } from '../../../task-runs'
import { TASK_STATUS_META } from '../../../utils'
import type { MyTaskListRow } from '../hooks'
import { activityLine, sprintLine } from '../utils'

interface Props {
  row: MyTaskListRow
  to: string
}

/**
 * One of your tasks. Its status is said once, as the badge on the right.
 * The line under the title says where it lives (its code, and its sprint
 * with which sprint that is, in words) and what is happening to it: a
 * teammate on it, or when it was finished.
 */
export function MyTaskRow({ row, to }: Props) {
  const { task, run, teammate } = row
  const status = TASK_STATUS_META[task.status]
  const subtitle = [task.code, sprintLine(row.sprint), activityLine(row)].filter(Boolean).join(' · ')

  return (
    <TaskHoverPreview row={row}>
      <RecordRow
        to={to}
        start={<TaskMark task={task} run={run} />}
        title={task.title}
        subtitle={subtitle}
        end={
          <HStack spacing="sm">
            {run && <Avatar src={teammate?.avatar_url} name={teammate?.name ?? run.agentSlug} size="xs" />}
            <Badge intent={status.badgeIntent}>{status.label}</Badge>
          </HStack>
        }
      />
    </TaskHoverPreview>
  )
}
