import { Boxes, ScrollText } from 'lucide-react'
import { Box, SimpleGrid } from '@chakra-ui/react'
import { Button, SettingsCard } from '@blacksmith/ui-kit'
import { LogsDrawer } from '../../../environments/tabs/deployment/components/logs-drawer'
import { ServerOfflineNotice } from '../../../environments/tabs/deployment/components/server-offline-notice'
import { ServiceTile } from '../../../environments/tabs/deployment/components/service-tile'
import { useRuntimeView, type RuntimeSource } from '../../../environments/tabs/deployment/hooks/use-runtime-view'

interface Props {
  projectId: string
  deploymentId: string
  source: RuntimeSource
}

/** The services of what it serves as a grid of tiles, those the web reaches first, each lit by how it runs and opening
 *  to its details and logs; every service's logs a button away. */
export function ServicesPanel({ projectId, deploymentId, source }: Props) {
  const view = useRuntimeView(projectId, deploymentId, source)
  const services = view.ordered
  if (view.isLoading || view.error || services.length === 0) return null
  return (
    <SettingsCard
      icon={<Boxes size={16} aria-hidden />}
      title={`Services · ${services.length}`}
      action={
        <Button variant="subtle" size="xs" leftIcon={<ScrollText size={12} aria-hidden />} onClick={view.openAll}>
          All logs
        </Button>
      }
    >
      {!view.isServerOnline && (
        <Box pb="sm">
          <ServerOfflineNotice reportedAt={view.reportedAt} />
        </Box>
      )}
      <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing="sm">
        {services.map((container) => {
          const network = view.networks.get(container.name)
          return network ? (
            <ServiceTile
              key={container.name}
              container={container}
              network={network}
              isReachedFromOutside={view.outside.includes(container)}
              isStale={!view.isServerOnline}
              onOpen={() => view.open(container)}
            />
          ) : null
        })}
      </SimpleGrid>
      <LogsDrawer view={view} />
    </SettingsCard>
  )
}
