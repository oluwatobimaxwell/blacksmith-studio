import { RecordList, Text } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupLink } from '../../../folding-group'
import { PlaceLink } from '../../../place'
import type { EnvironmentOverviewModel } from '../../hooks/use-environment-overview'
import { RecentDeployRow } from './recent-deploy-row'

/** How many of its newest deploys the overview lists; the rest are on its Deployments page. */
const SHOWN = 6

/** Its newest deploys as rows, each opening to its log, and the way to every one at the heading's end. */
export function RecentDeploys({ page }: { page: EnvironmentOverviewModel }) {
  const recent = page.deployments.slice(0, SHOWN)
  return (
    <FoldingGroup
      label="Recent deploys"
      isOnPage
      action={
        <FoldingGroupLink to={page.deploysHref} linkAs={PlaceLink}>
          All deploys
        </FoldingGroupLink>
      }
    >
      {recent.length === 0 ? (
        <Text py="sm" fontSize="13px" color="ink.muted">
          Nothing has been deployed here yet.
        </Text>
      ) : (
        <RecordList
          items={recent}
          getItemKey={(deployment) => deployment.id}
          renderItem={(deployment) => (
            <RecentDeployRow
              deployment={deployment}
              href={page.deploymentHref(deployment.id)}
              isLive={page.liveIds.includes(deployment.id)}
            />
          )}
          isOnPage
        />
      )}
    </FoldingGroup>
  )
}
