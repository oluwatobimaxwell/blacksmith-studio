import { Link } from 'react-router-dom'
import { Users } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import type { WorkloadRow } from '../../utils'
import { CappedList, DashboardCard } from '@/shared/components/dashboard-card'
import { WorkloadPerson } from './workload-person'

/** The most people the card lists; the rest open in a drawer. */
const SHOWN = 5

interface Props {
  rows: WorkloadRow[]
  sprintId: string
}

/** Who is on what: each person and the agent on the sprint, with the tasks they still have open, those carrying the
 *  most first; the first few here, everyone in a drawer a click away, and the project's people from its head. */
export function WorkloadCard({ rows, sprintId }: Props) {
  const p = useBuildPath()
  return (
    <DashboardCard
      title="Who's on what"
      icon={<Users size={13} strokeWidth={1.75} />}
      action={
        <Button
          as={Link}
          to={p.build(Path.ProjectSettingsMembers)}
          variant="link"
          fontSize="12px"
          color="ink.faint"
          _hover={{ color: 'ink' }}
        >
          People
        </Button>
      }
      empty={rows.length === 0 ? 'Nobody has picked up a task yet.' : undefined}
    >
      <CappedList
        items={rows}
        shown={SHOWN}
        title="Who's on what"
        subtitle="Everyone on the sprint, with the tasks they have open."
        render={(people) => (
          <Box as="ul" listStyleType="none">
            {people.map((row) => (
              <WorkloadPerson key={row.actor.id} row={row} sprintId={sprintId} />
            ))}
          </Box>
        )}
      />
    </DashboardCard>
  )
}
