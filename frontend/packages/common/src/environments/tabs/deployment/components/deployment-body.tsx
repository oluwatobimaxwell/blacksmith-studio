import { VStack } from '@chakra-ui/react'
import { Alert } from '@blacksmith/ui-kit'
import type { BuildLogModel } from '../hooks/use-build-log'
import type { DeploymentView } from '../hooks/use-deployment-view'
import type { RuntimeSource } from '../hooks/use-runtime-view'
import { BuildView } from './build-view'
import { RuntimeLogsConsole } from './runtime-logs-console'
import { RuntimeView } from './runtime-view'

/** What the views read of a deploy: its build, and for the one served, where it runs and what its services are. */
export interface DeploymentBodyModel extends BuildLogModel {
  view: DeploymentView
  setView: (view: DeploymentView) => void
  projectId: string
  /** The deploy being served, whose services run now. */
  deploymentId: string
  runtimeSource: RuntimeSource
  deployAgainError?: string
}

interface Props {
  tab: DeploymentBodyModel
  /** The page's head already says who stopped the build or why it failed: only its log, then. */
  isBuildHeaded?: boolean
}

/** Under a deploy's head, whichever of its views is open: for the one served, how it runs, what its services print or
 *  how it was built; for any other, how it was built. */
export function DeploymentBody({ tab, isBuildHeaded = false }: Props) {
  return (
    <VStack align="stretch" spacing="md" minW={0}>
      {tab.deployAgainError && <Alert intent="warning">{tab.deployAgainError}</Alert>}
      {tab.view === 'runtime' && (
        <RuntimeView
          projectId={tab.projectId}
          deploymentId={tab.deploymentId}
          source={tab.runtimeSource}
          onOpenLogs={() => tab.setView('logs')}
        />
      )}
      {tab.view === 'logs' && (
        <RuntimeLogsConsole projectId={tab.projectId} deploymentId={tab.deploymentId} source={tab.runtimeSource} />
      )}
      {tab.view === 'build' && <BuildView tab={tab} isHeaded={isBuildHeaded} />}
    </VStack>
  )
}
