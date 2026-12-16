import { Alert, Skeleton, Surface } from '@blacksmith/ui-kit'
import { LogViewer } from '../../../../log-viewer/log-viewer'
import { useRuntimeView, type RuntimeSource } from '../hooks/use-runtime-view'
import { RuntimeLogsBar } from './runtime-logs-bar'
import { RuntimeLogsStatus } from './runtime-logs-status'

interface Props {
  projectId: string
  deploymentId: string
  source: RuntimeSource
}

/** A running deploy's logs as they print: filtered by service and by how lines read, found, copied or downloaded, in
 *  colour on a dark ground, with whether they still come at the foot. */
export function RuntimeLogsConsole({ projectId, deploymentId, source }: Props) {
  const view = useRuntimeView(projectId, deploymentId, source)
  if (view.isLoading) return <Skeleton h="420px" borderRadius="lg" />
  if (view.error) return <Alert intent="warning">{view.error}</Alert>
  return (
    <Surface borderRadius="lg" p={0} overflow="hidden">
      <RuntimeLogsBar view={view} />
      <LogViewer
        lines={view.log.lines}
        gutterW="64px"
        emptyLabel={view.emptyLabel}
        maxH="calc(100vh - 380px)"
        source={view.logSource}
      />
      <RuntimeLogsStatus view={view} />
    </Surface>
  )
}
