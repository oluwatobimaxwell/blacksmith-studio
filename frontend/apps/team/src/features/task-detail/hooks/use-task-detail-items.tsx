import { Link } from 'react-router-dom'
import { Badge, Text, type DescriptionListItem } from '@blacksmith/ui-kit'
import type { Sprint, Task, TaskStatusEnum } from '@blacksmith/api'
import { sprintCode } from '@blacksmith/common'
import { useBuildPath } from '@/router/use-build-path'
import { sprintHomePath } from '@/router/sprint-home-path'
import { useCurrentProject } from '@/shared/hooks'
import { pickableStatuses, TASK_PRIORITY_META } from '@/shared/utils'
import { AssigneePicker } from '@/shared/components/assignee-picker'
import { DomainPicker } from '../components/domain-picker'
import { StatusPill } from '../components/status-pill'
import { formatTaskDue, unavailableStatuses } from '../utils'

interface Args {
  task: Task
  sprint: Sprint | undefined
  projectId: string
  currentUserId: number | null
  isReadOnly: boolean
  onChangeStatus: (status: TaskStatusEnum) => void
}

/**
 * The ticket's facts, as the rows of its details rail, each changed where it is shown. A row with nothing true to say
 * is dropped rather than filled with a dash: a due date that does not exist is not a fact.
 */
export function useTaskDetailItems({
  task,
  sprint,
  projectId,
  currentUserId,
  isReadOnly,
  onChangeStatus,
}: Args): DescriptionListItem[] {
  const p = useBuildPath()
  const { project } = useCurrentProject()
  const due = formatTaskDue(task.due_date)
  const priority = TASK_PRIORITY_META[task.priority]

  const items: DescriptionListItem[] = [
    {
      label: 'Status',
      value: (
        <StatusPill
          status={task.status}
          options={pickableStatuses(project?.is_flow === true)}
          onChange={onChangeStatus}
          isDisabled={isReadOnly}
          unavailable={unavailableStatuses(task)}
        />
      ),
    },
  ]
  if (priority) items.push({ label: 'Priority', value: <Badge intent={priority.badgeIntent}>{priority.label}</Badge> })
  items.push({
    label: 'Assignee',
    value: <AssigneePicker task={task} projectId={projectId} currentUserId={currentUserId} isReadOnly={isReadOnly} />,
  })
  items.push({ label: 'Domain', value: <DomainPicker task={task} isReadOnly={isReadOnly} /> })
  if (due) {
    items.push({
      label: 'Due',
      value: (
        <Text as="span" fontSize="13px" color={due.isOverdue ? 'danger' : 'ink'} fontWeight={due.isOverdue ? 600 : 400}>
          {due.isOverdue ? `Overdue, ${due.text}` : due.text}
        </Text>
      ),
    })
  }
  if (sprint) {
    items.push({
      label: 'Sprint',
      value: (
        <Link to={sprintHomePath(p, sprint)}>
          <Text as="span" fontSize="13px" color="ink" noOfLines={1} _hover={{ textDecoration: 'underline' }}>
            {sprint.is_backlog ? sprint.name : `${sprintCode(sprint.number)} · ${sprint.name}`}
          </Text>
        </Link>
      ),
    })
  }
  return items
}
