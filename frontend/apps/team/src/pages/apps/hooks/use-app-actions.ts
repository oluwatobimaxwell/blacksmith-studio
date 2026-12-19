import {
  organizationsAppsDestroyMutation,
  organizationsAppsPartialUpdateMutation,
  type AppInstallationWriteStatusEnum,
} from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useWorkspaceAppMutation } from '@/api/hooks/apps'

/** What can be done to an uploaded app from its row, each saying in a toast when the server refuses. */
export function useAppActions(workspaceId: string) {
  const failed = useFailureToast()
  const change = useWorkspaceAppMutation(workspaceId, organizationsAppsPartialUpdateMutation())
  const remove = useWorkspaceAppMutation(workspaceId, organizationsAppsDestroyMutation())
  const path = (installationId: string) => ({ org_id: workspaceId, installation_id: installationId })
  const setStatus = (installationId: string, status: AppInstallationWriteStatusEnum) =>
    change.mutate({ path: path(installationId), body: { status } }, { onError: failed('Could not change the app') })
  return {
    suspend: (installationId: string) => setStatus(installationId, 'suspended'),
    resume: (installationId: string) => setStatus(installationId, 'active'),
    remove: (installationId: string, onRemoved?: () => void) =>
      remove.mutate(
        { path: path(installationId) },
        { onSuccess: onRemoved, onError: failed('Could not remove the app') },
      ),
    isChanging: change.isPending,
    isRemoving: remove.isPending,
  }
}

export type AppActions = ReturnType<typeof useAppActions>
