import { useState } from 'react'
import { usePlace } from '../../place'
import type { DeployTarget } from '@blacksmith/api'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useDeployTarget } from '../../queries/deployments'

/** Deploying an environment's branch once confirmed, its images rebuilt from scratch if asked, then opening the deploy;
 *  why not, when it is refused. One with no servers yet is asked to add one first, on its Servers page. */
export function useDeployEnvironment(
  projectId: string,
  environment: DeployTarget | null,
  serversHref: string,
  onStarted: (deploymentId: string) => void,
) {
  const toast = useToast()
  const { go } = usePlace()
  const confirm = useDisclosure()
  const [rebuilds, setRebuilds] = useState(false)
  const deploy = useDeployTarget(projectId, environment?.id ?? '')
  const name = environment?.name ?? ''
  const needsServers = !!environment && !environment.infrastructure
  const close = () => {
    setRebuilds(false)
    confirm.onClose()
  }
  const deployNow = () => {
    if (!environment) return
    deploy.mutate(
      { path: { project_id: projectId, target_id: environment.id }, body: { rebuild: rebuilds } },
      {
        onSuccess: (started) => {
          close()
          onStarted(started.id)
        },
        onError: (error) => {
          close()
          toast({ intent: 'danger', title: `Could not deploy ${environment.name}`, description: error.message })
        },
      },
    )
  }
  return {
    isAsking: confirm.isOpen,
    ask: confirm.onOpen,
    cancel: close,
    isDeploying: deploy.isPending,
    /** Build its images again from scratch, with no build cache: asked only when it can deploy. */
    rebuilds,
    setRebuilds,
    offersRebuild: !needsServers,
    /** What the dialog asks: to deploy its branch, or, with nowhere to deploy yet, to add a server on its Servers page. */
    question: needsServers
      ? {
          title: `Add a server to ${name} first`,
          description: `${name} has no servers to deploy to yet. Add one, and it deploys there.`,
          confirmLabel: 'Add a server',
          confirm: () => {
            close()
            go(serversHref)
          },
        }
      : {
          title: `Deploy ${name}?`,
          description: `It deploys the newest commit on ${environment?.branch || 'its default branch'} to its servers.`,
          confirmLabel: 'Deploy',
          confirm: deployNow,
        },
  }
}

export type DeployEnvironmentModel = ReturnType<typeof useDeployEnvironment>
