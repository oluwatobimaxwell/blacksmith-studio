import { VStack } from '@chakra-ui/react'
import type { DeployTarget } from '@blacksmith/api'
import { PAGE_SIZE_MAX_W, SettingsSectionPage } from '@blacksmith/ui-kit'
import type { InfrastructuresSectionModel } from '../hooks/use-infrastructures-section'
import { useEnvironmentMetrics } from '../hooks/use-environment-metrics'
import { DeliveryPanel, ServersPanel } from './environment-cockpit'
import { FeatureBranches } from './feature-branches'

/** The feature environment's Overview: its branches, each its own environment, how they delivered and how busy its
 *  servers are. */
export function FeatureEnvironmentOverview({
  section,
  environment,
}: {
  section: InfrastructuresSectionModel
  environment: DeployTarget
}) {
  const metrics = useEnvironmentMetrics(section.projectId, environment, section.setup)
  return (
    <SettingsSectionPage title="Overview" description={environment.name} contentMaxW={PAGE_SIZE_MAX_W.xl}>
      <VStack align="stretch" spacing="lg">
        <FeatureBranches projectId={section.projectId} />
        <DeliveryPanel metrics={metrics.delivery} />
        <ServersPanel metrics={metrics} />
      </VStack>
    </SettingsSectionPage>
  )
}
