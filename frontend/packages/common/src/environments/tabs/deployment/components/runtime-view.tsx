import { Alert, Skeleton } from '@blacksmith/ui-kit'
import { useRuntimeView, type RuntimeSource } from '../hooks/use-runtime-view'
import { LogsDrawer } from './logs-drawer'
import { RuntimeServices } from './runtime-services'

interface Props {
  projectId: string
  deploymentId: string
  source: RuntimeSource
  /** Every service's logs together: the page's Logs view. */
  onOpenLogs: () => void
}

/** The deploy being served as it runs: its services, each opening to its details and logs in a drawer; every
 *  service's logs together are the page's Logs view. */
export function RuntimeView({ projectId, deploymentId, source, onOpenLogs }: Props) {
  const view = useRuntimeView(projectId, deploymentId, source)

  if (view.isLoading) return <Skeleton h="320px" borderRadius="lg" />
  if (view.error) return <Alert intent="warning">{view.error}</Alert>

  return (
    <>
      <RuntimeServices
        outside={view.outside}
        inside={view.inside}
        networks={view.networks}
        onOpen={view.open}
        onOpenAll={onOpenLogs}
        isStale={!view.isServerOnline}
        reportedAt={view.reportedAt}
      />
      <LogsDrawer view={view} />
    </>
  )
}
