import { Alert, Skeleton } from '@blacksmith/ui-kit'
import type { EnvironmentOverridesModel } from '../hooks/use-environment-overrides'

/** In a card's body while its services are read, or why they could not be; nothing once they are. */
export function OverrideServicesStatus({ overrides }: { overrides: EnvironmentOverridesModel }) {
  if (overrides.isReadingServices) return <Skeleton h="96px" mx="lg" mb="lg" borderRadius="md" />
  if (!overrides.servicesError) return null
  return (
    <Alert intent="warning" mx="lg" mb="lg">
      {overrides.servicesError}
    </Alert>
  )
}
