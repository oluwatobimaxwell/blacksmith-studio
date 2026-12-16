import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { Box } from '@chakra-ui/react'
import type { Sprint, Task, TaskLink, TaskStatusEnum } from '@blacksmith/api'
import { TaskLinks, useLinkedTaskRows } from '@blacksmith/common/task-links'
import { useTaskDetailItems } from '../../hooks/use-task-detail-items'
import { TaskFactRow } from './task-fact-row'
import { TaskPanelSection } from './task-panel-section'

interface Props {
  task: Task
  sprint: Sprint | undefined
  projectId: string
  currentUserId: number | null
  isReadOnly: boolean
  onChangeStatus: (status: TaskStatusEnum) => void
  /** Where a linked task's page is. */
  linkHref: (link: TaskLink) => string
  /** Where its code stands, under the facts. */
  development: ReactNode
}

/** The ticket's panel down the right, a section each under its name: its details, each changed where it is shown,
 *  where its code stands, and the tasks it is linked to. */
export function TaskDetails({
  task,
  sprint,
  projectId,
  currentUserId,
  isReadOnly,
  onChangeStatus,
  linkHref,
  development,
}: Props) {
  const items = useTaskDetailItems({ task, sprint, projectId, currentUserId, isReadOnly, onChangeStatus })
  const linkedRows = useLinkedTaskRows(task)
  return (
    <Flex direction="column" gap="xl">
      <TaskPanelSection title="Details">
        <Box as="dl">
          {items.map((item, index) => (
            <TaskFactRow key={index} label={item.label}>
              {item.value}
            </TaskFactRow>
          ))}
        </Box>
      </TaskPanelSection>
      {development}
      <TaskLinks task={task} hrefOf={linkHref} rows={linkedRows} columns={1} />
    </Flex>
  )
}
