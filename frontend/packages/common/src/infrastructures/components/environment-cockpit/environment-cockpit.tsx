import { Grid, VStack } from '@chakra-ui/react'
import type { EnvironmentOverviewModel } from '../../hooks/use-environment-overview'
import { useEnvironmentMetrics } from '../../hooks/use-environment-metrics'
import { COCKPIT_PAIR } from '../../utils/cockpit-pair'
import { CockpitHero } from './cockpit-hero'
import { DeliveryPanel } from './delivery-panel'
import { RecentDeploys } from './recent-deploys'
import { ServersPanel } from './servers-panel'
import { ServicesPanel } from './services-panel'

/**
 * A deployed environment's overview:
 *
 *   How it is, what it serves, the move that fits; its newest deploy stage by stage
 *   Its services, a tile each
 *   Delivery, last 30 days ·········· Recent deploys
 *   How busy its servers are
 */
export function EnvironmentCockpit({ page }: { page: EnvironmentOverviewModel }) {
  const metrics = useEnvironmentMetrics(page.projectId, page.environment, page.setup)
  return (
    <VStack align="stretch" spacing="lg" sx={{ containerType: 'inline-size' }}>
      <CockpitHero page={page} />
      {page.live && (
        <ServicesPanel projectId={page.projectId} deploymentId={page.live.id} source={page.runtimeSource} />
      )}
      <Grid sx={COCKPIT_PAIR} gap="lg" alignItems="start">
        <DeliveryPanel metrics={metrics.delivery} />
        <RecentDeploys page={page} />
      </Grid>
      <ServersPanel metrics={metrics} />
    </VStack>
  )
}
