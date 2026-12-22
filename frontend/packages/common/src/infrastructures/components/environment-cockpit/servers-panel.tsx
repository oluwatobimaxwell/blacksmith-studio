import { SegmentedControl, Text } from '@blacksmith/ui-kit'
import { FoldingGroup } from '../../../folding-group'
import { ServerPerformance } from '../../../environments/tabs/server/components/server-performance'
import type { EnvironmentMetricsModel } from '../../hooks/use-environment-metrics'

/** How busy the environment's servers have been, one picked at a time when it has more than one, for those who see its
 *  servers in full. */
export function ServersPanel({ metrics }: { metrics: EnvironmentMetricsModel }) {
  return (
    <FoldingGroup
      label="Servers"
      isOnPage
      action={
        metrics.canSeeServers && metrics.serverOptions.length > 1 ? (
          <SegmentedControl
            options={metrics.serverOptions}
            value={metrics.server?.id ?? ''}
            onChange={metrics.pickServer}
            size="xs"
            isFullWidth={false}
            ariaLabel="Which server"
          />
        ) : undefined
      }
    >
      {metrics.canSeeServers ? (
        <ServerPerformance metrics={metrics.charts} />
      ) : (
        <Text fontSize="13px" color="ink.muted">
          How busy its servers are shows here for your workspace's owners and admins.
        </Text>
      )}
    </FoldingGroup>
  )
}
