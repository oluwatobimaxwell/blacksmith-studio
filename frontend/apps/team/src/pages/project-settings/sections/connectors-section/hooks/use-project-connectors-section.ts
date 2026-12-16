import { parseApiError, type ProjectConnector } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useProjectConnectors, useToggleProjectConnector } from '@/api/hooks/connectors'
import { useConnectorAccount } from '@/features/connectors'
import { useCurrentProject } from '@/shared/hooks'

/** The workspace's connectors as this project sees them, whether the reader may turn them on, and the toggle. */
export function useProjectConnectorsSection(projectId: string) {
  const toast = useToast()
  const { project } = useCurrentProject()
  const connectors = useProjectConnectors(projectId)
  const toggle = useToggleProjectConnector(projectId)
  return {
    connectors: connectors.data ?? [],
    isLoading: connectors.isLoading,
    canManage: Boolean(project?.can_manage),
    account: useConnectorAccount(projectId),
    setEnabled: (connector: ProjectConnector, enabled: boolean) =>
      toggle.mutate(
        { path: { project_id: projectId, connector_id: connector.id }, body: { is_enabled: enabled } },
        {
          onError: (error) =>
            toast({
              intent: 'danger',
              title: 'Could not change the connector',
              description: parseApiError(error).message,
            }),
        },
      ),
  }
}
