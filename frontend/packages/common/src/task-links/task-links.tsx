import { Box, SimpleGrid, type SimpleGridProps } from '@chakra-ui/react'
import type { Task, TaskLink } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import type { TaskRunRow } from '../task-runs'
import { TaskLinkGroup } from './task-link-group'

interface TaskLinksProps {
  task: Task
  /** Where a linked task's page is, in the app showing it. */
  hrefOf: (link: TaskLink) => string
  /** The linked tasks in full, from `useLinkedTaskRows`, for their hover previews. */
  rows: ReadonlyMap<string, TaskRunRow>
  /** The two groups side by side from tablets up by default; one under the other in a narrow column. */
  columns?: SimpleGridProps['columns']
}

/** The tasks this one is linked to, both ways, each a way to it. Nothing for a task with no links. */
export function TaskLinks({ task, hrefOf, rows, columns = { base: 1, md: 2 } }: TaskLinksProps) {
  if (task.waits_on.length === 0 && task.needed_by.length === 0) return null
  return (
    <Box as="section" aria-labelledby="task-links-title">
      <Text id="task-links-title" variant="eyebrow" mb="md">
        Linked tasks
      </Text>
      <SimpleGrid columns={columns} spacing="lg">
        <TaskLinkGroup
          label="Waits on"
          hint="These have to be done before this one can start."
          links={task.waits_on}
          hrefOf={hrefOf}
          rows={rows}
        />
        <TaskLinkGroup
          label="Needed by"
          hint="These wait on this one."
          links={task.needed_by}
          hrefOf={hrefOf}
          rows={rows}
        />
      </SimpleGrid>
    </Box>
  )
}
