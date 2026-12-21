import { ScrollText } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, RecordList } from '@blacksmith/ui-kit'
import { FoldingGroup } from '../../../folding-group'
import { LogsDrawer } from '../../../environments/tabs/deployment/components/logs-drawer'
import { ServerOfflineNotice } from '../../../environments/tabs/deployment/components/server-offline-notice'
import { ServiceRow } from '../../../environments/tabs/deployment/components/service-row'
import { useRuntimeView, type RuntimeSource } from '../../../environments/tabs/deployment/hooks/use-runtime-view'
import { serviceRows } from '../../../environments/tabs/deployment/utils/service-rows'

interface Props {
  projectId: string
  deploymentId: string
  source: RuntimeSource
}

/** The services of what it serves as rows, those the web reaches first, each saying how it runs and opening to its
 *  details and logs; every service's logs a button away. */
export function ServicesPanel({ projectId, deploymentId, source }: Props) {
  const view = useRuntimeView(projectId, deploymentId, source)
  const services = serviceRows(view.ordered, view.networks)
  if (view.isLoading || view.error || services.length === 0) return null
  return (
    <FoldingGroup
      label="Services"
      count={services.length}
      isOnPage
      action={
        <Button variant="ghost" size="sm" leftIcon={<ScrollText size={14} aria-hidden />} onClick={view.openAll}>
          All logs
        </Button>
      }
    >
      {!view.isServerOnline && (
        <Box py="sm">
          <ServerOfflineNotice reportedAt={view.reportedAt} />
        </Box>
      )}
      <RecordList
        items={services}
        getItemKey={({ container }) => container.name}
        renderItem={({ container, network }) => (
          <ServiceRow
            container={container}
            network={network}
            isStale={!view.isServerOnline}
            onOpen={() => view.open(container)}
          />
        )}
        isOnPage
      />
      <LogsDrawer view={view} />
    </FoldingGroup>
  )
}
