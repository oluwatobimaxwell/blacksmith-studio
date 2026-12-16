import { usePlace } from '../../place'
import type { DeployTarget } from '@blacksmith/api'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useRedeployProjectEnvironment } from '../../queries/deployments'
import { environmentDeploysHref } from '../utils/environment-deploy-hrefs'

/** Whether what an environment deploys to runs what it was before a setting changed, and deploying it again once
 *  confirmed: the deploy it starts then opens, or its Deployments when it starts several, one per branch. */
export function useEnvironmentRedeploy(projectId: string, environment: DeployTarget | null, environmentHref: string) {
  const toast = useToast()
  const { go } = usePlace()
  const confirm = useDisclosure()
  const redeploy = useRedeployProjectEnvironment(projectId)
  return {
    isNeeded: !!environment?.needs_redeploy,
    isRedeploying: redeploy.isPending,
    isAsking: confirm.isOpen,
    ask: confirm.onOpen,
    cancel: confirm.onClose,
    name: environment?.name ?? '',
    redeploy: () => {
      if (!environment) return
      redeploy.mutate(
        { path: { project_id: projectId, target_id: environment.id } },
        {
          onSuccess: (started) => {
            confirm.onClose()
            go(environmentDeploysHref(environmentHref, started.length === 1 ? started[0]?.id : undefined))
          },
          onError: (error) => {
            confirm.onClose()
            toast({ intent: 'danger', title: 'Could not redeploy', description: error.message })
          },
        },
      )
    },
  }
}

export type EnvironmentRedeployModel = ReturnType<typeof useEnvironmentRedeploy>
