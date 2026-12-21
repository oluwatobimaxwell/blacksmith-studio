import { VStack } from '@chakra-ui/react'
import type { EnvironmentOverviewModel } from '../../hooks/use-environment-overview'
import { useEnvironmentMetrics } from '../../hooks/use-environment-metrics'
import { CockpitHero } from './cockpit-hero'
import { DeliveryPanel } from './delivery-panel'
import { RecentDeploys } from './recent-deploys'
import { ServersPanel } from './servers-panel'
import { ServicesPanel } from './services-panel'

/**
 * A deployed environment's overview, on the page:
 *
 *   How it is, what it serves, the move that fits; its newest deploy stage by stage
 *   Its services, a row each
 *   Its recent deploys, a row each
 *   Delivery, last 30 days
 *   How busy its servers are
 */
export function EnvironmentCockpit({ page }: { page: EnvironmentOverviewModel }) {
  const metrics = useEnvironmentMetrics(page.projectId, page.environment, page.setup)
  return (
    <VStack align="stretch" spacing="xl">
      <CockpitHero page={page} />
      {page.live && (
        <ServicesPanel projectId={page.projectId} deploymentId={page.live.id} source={page.runtimeSource} />
      )}
      <RecentDeploys page={page} />
      <DeliveryPanel metrics={metrics.delivery} />
      <ServersPanel metrics={metrics} />
    </VStack>
  )
}
