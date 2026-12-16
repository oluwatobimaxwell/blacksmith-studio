import { usePlace } from '../../../../place'
import { getErrorMessage, type WebService } from '@blacksmith/api'
import { useStateParam } from '../../../../hooks/use-state-param'
import { useDeployEnvironment, useDeployment } from '../../../../queries/deployments'
import { deploymentTitle } from '../../../utils/deployment-title'
import { useBuildLog } from './use-build-log'

export type DeploymentView = 'runtime' | 'logs' | 'build'

const NONE: never[] = []

interface Options {
  projectId: string
  deploymentId: string
  /** The deploys being served: only those run now, every other has its build log and nothing more. */
  liveIds: readonly string[]
  canManage: boolean
  /** The ports set for its web services, read when the server does not say which a service listens on. */
  webServices?: Pick<WebService, 'service' | 'port'>[]
  /** Where another deploy opens, for one deployed again. */
  hrefOf: (deploymentId: string) => string
}

/** One deploy: its stages, why it failed, its build log followed while it runs and searched, copied or downloaded,
 *  deploying its commit again, and for a deploy being served, how it runs now. */
export function useDeploymentView({ projectId, deploymentId, liveIds, canManage, webServices, hrefOf }: Options) {
  const { go } = usePlace()
  const deployment = useDeployment(projectId, deploymentId)
  const environmentId = deployment.data?.environment ?? ''
  const again = useDeployEnvironment(projectId, environmentId)
  const build = useBuildLog(deployment.data)
  const { isRunning } = build
  const isServed = !!deploymentId && liveIds.includes(deploymentId)
  const [chosenView, setView] = useStateParam<DeploymentView>('view', 'runtime')

  return {
    ...build,
    title: deployment.data ? deploymentTitle(deployment.data) : 'Deploy',
    isLoading: deployment.isPending,
    isMissing: deployment.isError,
    isServed,
    liveId: isServed ? deploymentId : undefined,
    view: isServed ? chosenView : 'build',
    setView,
    projectId,
    deploymentId,
    environmentId,
    /** What its Runtime view reads besides the server: its own web addresses, and whether a terminal opens. */
    runtimeSource: { addresses: deployment.data?.addresses ?? NONE, webServices, canManage },
    canStop: canManage && isRunning,
    /** Once it has ended, and for whoever may deploy: the same commit, with today's setup and variables. */
    canDeployAgain: canManage && !isRunning && !!deployment.data?.commit_sha && !!environmentId,
    isDeployingAgain: again.isPending,
    deployAgainError: again.error ? getErrorMessage(again.error) : '',
    deployAgain: () => {
      if (!environmentId || !deployment.data) return
      again.mutate(
        { path: { project_id: projectId, id: environmentId }, body: { commit_sha: deployment.data.commit_sha } },
        { onSuccess: (started) => go(hrefOf(started.id)) },
      )
    },
  }
}

export type DeploymentViewModel = ReturnType<typeof useDeploymentView>
