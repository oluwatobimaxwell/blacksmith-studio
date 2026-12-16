import { getErrorMessage, type Deployment } from '@blacksmith/api'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useStopDeployment } from '../../queries/deployments'

/** Stopping a running deploy, once its confirmation is accepted. */
export function useStopDeploy(projectId: string, environmentId: string, deployment: Deployment) {
  const confirm = useDisclosure()
  const toast = useToast()
  const stop = useStopDeployment(projectId, environmentId, deployment.id)
  return {
    confirm,
    isStopping: stop.isPending,
    stop: () =>
      stop.mutate(
        { path: { project_id: projectId, deployment_id: deployment.id } },
        {
          onSuccess: confirm.onClose,
          onError: (error) => {
            confirm.onClose()
            toast({ intent: 'danger', title: 'Could not stop the deploy', description: getErrorMessage(error) })
          },
        },
      ),
  }
}
