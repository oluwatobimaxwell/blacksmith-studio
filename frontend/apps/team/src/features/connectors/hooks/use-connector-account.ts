import { useLocation } from 'react-router-dom'
import { parseApiError } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useConnectConnectorAccount, useDisconnectConnectorAccount } from '@/api/hooks/connectors'
import { leaveForSignIn, returnPath } from '../utils'

/** Signing in to a connector's service with your own account, from a project, coming back to this page; and signing
 *  out of it. */
export function useConnectorAccount(projectId: string) {
  const toast = useToast()
  const location = useLocation()
  const connect = useConnectConnectorAccount()
  const disconnect = useDisconnectConnectorAccount(projectId)
  const failed = (title: string) => (error: unknown) =>
    toast({
      intent: 'danger',
      title,
      description: parseApiError(error).message,
    })
  return {
    /** The connector being signed in to or out of, while it is. */
    busyId:
      connect.isPending || connect.isSuccess
        ? connect.variables?.path.connector_id
        : disconnect.isPending
          ? disconnect.variables?.path.connector_id
          : undefined,
    connect: (connectorId: string) =>
      connect.mutate(
        {
          path: { project_id: projectId, connector_id: connectorId },
          body: { return_to: returnPath(location) },
        },
        {
          onSuccess: (link) => leaveForSignIn(link.authorize_url),
          onError: failed('Could not start signing in'),
        },
      ),
    disconnect: (connectorId: string) =>
      disconnect.mutate(
        { path: { project_id: projectId, connector_id: connectorId } },
        { onError: failed('Could not sign out') },
      ),
  }
}

export type ConnectorAccountActions = ReturnType<typeof useConnectorAccount>
