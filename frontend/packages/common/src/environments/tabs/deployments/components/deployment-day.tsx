import { RecordList } from '@blacksmith/ui-kit'
import { FoldingGroup } from '../../../../folding-group'
import { formatClockTime } from '../../../../utils/format-clock-time'
import { DeployRow } from '../../../components/deploy-row'
import type { DeploymentDay as Day } from '../utils/deployment-days'

interface Props {
  day: Day
  hrefOf: (deploymentId: string) => string
  liveIds: readonly string[]
}

/** One day of deploys under a folding heading, its name and how it went, then its deploys as rows, each at its time of
 *  day. */
export function DeploymentDay({ day, hrefOf, liveIds }: Props) {
  return (
    <FoldingGroup label={day.label} count={day.summary} isOnPage>
      <RecordList
        items={day.deployments}
        getItemKey={(deployment) => deployment.id}
        renderItem={(deployment) => (
          <DeployRow
            deployment={deployment}
            href={hrefOf(deployment.id)}
            isLive={liveIds.includes(deployment.id)}
            time={formatClockTime(deployment.created_at)}
          />
        )}
        isOnPage
      />
    </FoldingGroup>
  )
}
