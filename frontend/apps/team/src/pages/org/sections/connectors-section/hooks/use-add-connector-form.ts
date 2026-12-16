import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { organizationsConnectorsCreateMutation, parseApiError } from '@blacksmith/api'
import { useStartConnectorSignIn, useWorkspaceConnectorMutation } from '@/api/hooks/connectors'
import { leaveForSignIn, returnPath } from '@/features/connectors'
import { connectorRequest, EMPTY_CONNECTOR_FORM, isConnectorFormReady, type ConnectorFormValues } from '../utils'

/** The add-a-connector form: its values, whether it can be sent, and why the server refused it when it did. One its
 *  members sign in to is added by the admin's own sign-in, which the form leaves for. */
export function useAddConnectorForm(workspaceId: string, onAdded: () => void) {
  const location = useLocation()
  const add = useWorkspaceConnectorMutation(workspaceId, organizationsConnectorsCreateMutation())
  const signIn = useStartConnectorSignIn()
  const [values, setValues] = useState<ConnectorFormValues>(EMPTY_CONNECTOR_FORM)
  const reset = () => {
    setValues(EMPTY_CONNECTOR_FORM)
    add.reset()
    signIn.reset()
  }
  const failed = add.error ?? signIn.error
  return {
    values,
    set: (field: keyof ConnectorFormValues, value: string) => setValues((current) => ({ ...current, [field]: value })),
    isReady: isConnectorFormReady(values),
    isAdding: add.isPending || signIn.isPending || signIn.isSuccess,
    error: failed ? parseApiError(failed).message : '',
    reset,
    submit: () =>
      values.auth === 'oauth'
        ? signIn.mutate(
            {
              path: { org_id: workspaceId },
              body: { name: values.name.trim(), url: values.url.trim(), return_to: returnPath(location) },
            },
            { onSuccess: (link) => leaveForSignIn(link.authorize_url) },
          )
        : add.mutate(
            { path: { org_id: workspaceId }, body: connectorRequest(values) },
            {
              onSuccess: () => {
                reset()
                onAdded()
              },
            },
          ),
  }
}

export type AddConnectorForm = ReturnType<typeof useAddConnectorForm>
