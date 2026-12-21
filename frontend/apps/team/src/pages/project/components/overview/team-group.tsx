import { RecordList } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupLink } from '@blacksmith/common/folding-group'
import { teamGroups, type TeamAtWorkRow } from '../../utils'
import { TeamIdleRow } from './team-idle-row'
import { TeamRow } from './team-row'

interface Props {
  team: TeamAtWorkRow[]
  teamHref: string
  /** Opens the reader's own tasks, from their row. */
  onOpenMyTasks: () => void
}

/** The project's people and the agent: the reader first, then those with something on, each with what it is, and the
 *  idle folded into one row; the people page at the heading's end. */
export function TeamGroup({ team, teamHref, onOpenMyTasks }: Props) {
  const { shown, idle, idleLine } = teamGroups(team)
  return (
    <FoldingGroup label="Team" isOnPage action={<FoldingGroupLink to={teamHref}>People</FoldingGroupLink>}>
      <RecordList
        items={shown}
        getItemKey={(row) => row.id}
        renderItem={(row) => <TeamRow row={row} onOpenMyTasks={row.isYou ? onOpenMyTasks : undefined} />}
        isOnPage
      />
      {idle.length > 0 && <TeamIdleRow idle={idle} line={idleLine} />}
    </FoldingGroup>
  )
}
