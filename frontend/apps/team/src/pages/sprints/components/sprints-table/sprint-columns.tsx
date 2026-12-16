import type { Sprint } from '@blacksmith/api'
import { AvatarStack, Text, type DataTableColumn } from '@blacksmith/ui-kit'
import { SprintStatusBadge } from '@/shared/components/sprint-status-badge'
import { sprintFaces } from '../../utils'
import { SprintDatesCell } from './sprint-dates-cell'
import { SprintNameCell } from './sprint-name-cell'
import { SprintProgressCell } from './sprint-progress-cell'

const MAX_FACES = 5

/** The Sprints table's columns: the sprint, where it stands, when it runs, how far along it is, what blocks it, and
 *  who is on it. */
export function sprintColumns(): DataTableColumn<Sprint>[] {
  return [
    {
      id: 'sprint',
      header: 'Sprint',
      cell: (sprint) => <SprintNameCell sprint={sprint} />,
      tdProps: { maxW: '360px' },
    },
    { id: 'status', header: 'Status', cell: (sprint) => <SprintStatusBadge status={sprint.status} />, width: '120px' },
    { id: 'dates', header: 'Dates', cell: (sprint) => <SprintDatesCell sprint={sprint} />, width: '180px' },
    { id: 'progress', header: 'Progress', cell: (sprint) => <SprintProgressCell sprint={sprint} />, width: '200px' },
    {
      id: 'blocked',
      header: 'Blocked',
      isNumeric: true,
      width: '90px',
      cell: (sprint) => (
        <Text as="span" fontSize="13px" color={sprint.task_counts.blocked ? 'danger.text' : 'ink.faint'}>
          {sprint.task_counts.blocked || '—'}
        </Text>
      ),
    },
    {
      id: 'team',
      header: 'Team',
      width: '150px',
      cell: (sprint) => (
        <AvatarStack
          items={sprintFaces(sprint.members)}
          max={MAX_FACES}
          size="xs"
          spacing="-6px"
          borderColor="surface.paper"
        />
      ),
    },
  ]
}
