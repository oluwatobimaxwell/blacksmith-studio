import type { DeploymentAddress } from '@blacksmith/api'
import { useDisclosure } from '@blacksmith/ui-kit'
import { useStateParam } from '../../../hooks/use-state-param'
import type { DeploymentView } from '../../tabs/deployment/hooks/use-deployment-view'
import type { BranchEnvironmentModel } from './use-branch-environment'

const NONE: DeploymentAddress[] = []

/**
 * Under a branch's feature environment, what is shown of it, logs only when asked for: while a deploy is served, how
 * its services run, each opening to its own logs, with every service's logs together and the newest build's log a tab
 * away; before one is, the newest build's log, opened from a button.
 */
export function useBranchDeploymentView(model: BranchEnvironmentModel) {
  const [view, setView] = useStateParam<DeploymentView>('view', 'runtime')
  const buildLog = useDisclosure()
  const served = model.isUp ? (model.environment?.live ?? null) : null
  return {
    isServed: !!served,
    /** Before anything is served: whether the newest build's log is open. */
    buildLog,
    body: {
      ...model.build,
      view: served ? view : 'build',
      setView,
      projectId: model.projectId,
      deploymentId: served?.id ?? '',
      runtimeSource: { addresses: served?.addresses ?? NONE, canManage: model.canDeploy },
    },
  }
}

export type BranchDeploymentView = ReturnType<typeof useBranchDeploymentView>
