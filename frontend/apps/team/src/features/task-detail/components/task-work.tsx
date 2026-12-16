import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { LatestView } from './latest-view'
import { TaskBrief } from './task-brief'
import { TaskHeading } from './task-heading'

interface Props {
  task: Task
  /** What is happening on it now, under the title. */
  status: ReactNode
  /** Its facts, folded under the status, where there is no rail beside the work for them. */
  details?: ReactNode
  /** The discussion, under the brief. */
  tabs: ReactNode
}

/** The ticket's work column: its title and what is happening on it, the brief with the newest view above its criteria,
 *  then its discussion. */
export function TaskWork({ task, status, details, tabs }: Props) {
  return (
    <Flex direction="column" gap="xxl" align="stretch">
      <Flex direction="column" gap="lg">
        <TaskHeading task={task} />
        {status}
        {details}
      </Flex>
      <TaskBrief task={task} beforeCriteria={<LatestView taskId={task.id} />} />
      {tabs}
    </Flex>
  )
}
