import { LogsDrawer } from '../../../environments/tabs/deployment/components/logs-drawer'
import { RuntimeServices } from '../../../environments/tabs/deployment/components/runtime-services'
import { useRuntimeView, type RuntimeSource } from '../../../environments/tabs/deployment/hooks/use-runtime-view'

interface Props {
  projectId: string
  deploymentId: string
  source: RuntimeSource
}

/** The services of what it serves as rows, those the web reaches first, each saying how it runs and opening to its
 *  details and logs; every service's logs a button away, in a drawer. Nothing while they load or before any. */
export function ServicesPanel({ projectId, deploymentId, source }: Props) {
  const view = useRuntimeView(projectId, deploymentId, source)
  if (view.isLoading || view.error || view.ordered.length === 0) return null
  return (
    <>
      <RuntimeServices view={view} onOpenAll={view.openAll} />
      <LogsDrawer view={view} />
    </>
  )
}
