import { HStack } from '@chakra-ui/react'
import type { Sprint } from '@blacksmith/api'
import type { MyTasksState } from '../../../queries/tasks'
import { FilterMenu } from '../../../filter-menu'
import { sprintOptions, statusOptions } from '../utils'

interface Props {
  state: MyTasksState
  sprints: Sprint[]
  sprintId: string
  onSprintChange: (sprintId: string) => void
  status: string
  onStatusChange: (status: string) => void
}

/** Narrow the list to one sprint, and open work to one status, as chips that open their choices. */
export function MyTasksFilters({ state, sprints, sprintId, onSprintChange, status, onStatusChange }: Props) {
  return (
    <HStack spacing="sm">
      <FilterMenu label="Sprint" options={sprintOptions(sprints)} value={sprintId} onChange={onSprintChange} />
      {state === 'open' && (
        <FilterMenu label="Status" options={statusOptions()} value={status} onChange={onStatusChange} />
      )}
    </HStack>
  )
}
