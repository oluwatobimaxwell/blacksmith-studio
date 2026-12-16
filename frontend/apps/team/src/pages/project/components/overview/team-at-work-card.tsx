import { Link as RouterLink } from 'react-router-dom'
import { Users } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Link } from '@blacksmith/ui-kit'
import { DashboardCard } from '@/shared/components/dashboard-card'
import { teamGroups, type TeamAtWorkRow } from '../../utils'
import { TeamIdleRow } from './team-idle-row'
import { TeamRow } from './team-row'

/** The project's people and the agent: the reader first, then those with something on, each with what it is, and
 *  the idle folded into one line. */
interface Props {
  team: TeamAtWorkRow[]
  teamHref: string
  /** Opens the reader's own tasks, from their row. */
  onOpenMyTasks: () => void
}

export function TeamAtWorkCard({ team, teamHref, onOpenMyTasks }: Props) {
  const { shown, idle, idleLine } = teamGroups(team)
  return (
    <DashboardCard
      title="Team at work"
      icon={<Users size={13} strokeWidth={1.75} />}
      action={
        <Link as={RouterLink} to={teamHref} fontSize="12px" color="ink.muted">
          People
        </Link>
      }
    >
      <VStack as="ul" align="stretch" spacing={0} listStyleType="none">
        {shown.map((row) => (
          <TeamRow key={row.id} row={row} onOpenMyTasks={row.isYou ? onOpenMyTasks : undefined} />
        ))}
        {idle.length > 0 && <TeamIdleRow idle={idle} line={idleLine} />}
      </VStack>
    </DashboardCard>
  )
}
