import type { DeployTarget } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useChangeProjectEnvironment } from '../../queries/deployments'

/** The environment deploying to the servers of an infrastructure from its next deploy, as when its first is added. */
export function usePointEnvironment(projectId: string, environment: DeployTarget | null) {
  const toast = useToast()
  const change = useChangeProjectEnvironment(projectId)
  return {
    point: (infrastructureId: string) =>
      environment &&
      change.mutate(
        { path: { project_id: projectId, target_id: environment.id }, body: { infrastructure: infrastructureId } },
        {
          onError: (error) =>
            toast({ intent: 'danger', title: `Could not add it to ${environment.name}`, description: error.message }),
        },
      ),
  }
}
