import { RecordList } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupEmpty, FoldingGroupLink } from '@blacksmith/common/folding-group'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { CappedList } from '@/shared/components/dashboard-card'
import { useTicketDrawer } from '@/shared/ticket-link'
import type { WorkloadRow } from '../../utils'
import { WorkloadPerson } from './workload-person'

/** The most people the page lists; the rest open in a drawer. */
const SHOWN = 5

interface Props {
  rows: WorkloadRow[]
}

/** Who is on what: each person and the agent on the sprint, with the tasks they still have open, those carrying the
 *  most first; the first few here, everyone in a drawer a click away, and the project's people from its heading. */
export function WorkloadGroup({ rows }: Props) {
  const { hrefOf } = useTicketDrawer()
  const p = useBuildPath()
  return (
    <FoldingGroup
      label="Who's on what"
      isOnPage
      action={<FoldingGroupLink to={p.build(Path.ProjectSettingsMembers)}>People</FoldingGroupLink>}
    >
      {rows.length === 0 ? (
        <FoldingGroupEmpty>Nobody has picked up a task yet.</FoldingGroupEmpty>
      ) : (
        <CappedList
          items={rows}
          shown={SHOWN}
          title="Who's on what"
          subtitle="Everyone on the sprint, with the tasks they have open."
          render={(people) => (
            <RecordList
              items={people}
              getItemKey={(row) => row.actor.id}
              renderItem={(row) => <WorkloadPerson row={row} hrefOf={hrefOf} />}
              isOnPage
            />
          )}
        />
      )}
    </FoldingGroup>
  )
}
