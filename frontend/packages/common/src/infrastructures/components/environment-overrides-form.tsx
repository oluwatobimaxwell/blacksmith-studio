import { VStack } from '@chakra-ui/react'
import type { EnvironmentOverridesModel } from '../hooks/use-environment-overrides'
import { OverridesComposeCard } from './overrides-compose-card'
import { OverridesRolloutCard } from './overrides-rollout-card'
import { OverridesServicesCard } from './overrides-services-card'

/** What an environment sets differently from the project's settings, a section for each group, saved together from the
 *  page's save bar. */
export function EnvironmentOverridesForm({ overrides }: { overrides: EnvironmentOverridesModel }) {
  return (
    <form onSubmit={overrides.submit}>
      <VStack align="stretch" spacing="xxl">
        <OverridesComposeCard overrides={overrides} />
        <OverridesServicesCard overrides={overrides} />
        <OverridesRolloutCard overrides={overrides} />
      </VStack>
    </form>
  )
}
