import { projectsConnectorsAccountCreateMutation, useApiMutation } from '@blacksmith/api'

/** Start signing in to a connector's service with your own account. Answers with where to send you. */
export function useConnectConnectorAccount() {
  return useApiMutation(projectsConnectorsAccountCreateMutation())
}
